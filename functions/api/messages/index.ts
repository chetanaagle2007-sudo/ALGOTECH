import { sendNewMessageNotification } from '../emailNotifications.ts';
import { validateClientReference } from '../../_lib/clientReferences.ts';
import { validateAttachmentMetadata } from '../../../shared/platform.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';
import {
  isSegregatedRecord,
  isSegregatedUser,
  loadSegregatedTestSets,
  shouldIncludeArchivedTest,
} from '../../_lib/testDataSegregation.ts';


export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  const method = context.request.method;

  if (method !== 'GET' && method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and POST are accepted.', correlationId, {
      Allow: 'GET, POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { actor, adminClient } = auth;

  if (method === 'GET') {
    const url = new URL(context.request.url);
    const conversationId = url.searchParams.get('conversationId');
    const { limit, offset } = getPaginationParams(context.request.url);

    let convQuery = adminClient
      .from('conversations')
      .select('id, client_id, project_id, subject, status, last_message_at, created_at, updated_at')
      .order('last_message_at', { ascending: false, nullsFirst: false })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (actor.role !== 'admin') {
      convQuery = convQuery.eq('client_id', actor.userId);
    }

    const { data: conversations, error: convErr } = await convQuery;
    if (convErr) {
      return errorResponse(500, 'CONVERSATIONS_LOAD_FAILED', 'Unable to load conversations.', correlationId);
    }

    let messages: Array<Record<string, unknown>> = [];
    if (conversationId) {
      if (!isUuid(conversationId)) {
        return errorResponse(400, 'INVALID_CONVERSATION', 'Invalid conversation ID.', correlationId);
      }

      const { data: targetConv } = await adminClient
        .from('conversations')
        .select('id, client_id')
        .eq('id', conversationId)
        .maybeSingle<{ id: string; client_id: string }>();

      if (!targetConv) {
        return errorResponse(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.', correlationId);
      }
      if (actor.role !== 'admin' && targetConv.client_id !== actor.userId) {
        return errorResponse(403, 'FORBIDDEN', 'You do not have access to this conversation.', correlationId);
      }

      const { data: msgRows, error: msgErr } = await adminClient
        .from('messages')
        .select('id, conversation_id, sender_id, sender_role, body, read_at, read_by, created_at')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true })
        .limit(200);

      if (msgErr) {
        return errorResponse(500, 'MESSAGES_LOAD_FAILED', 'Unable to load conversation messages.', correlationId);
      }

      const { data: attachRows } = await adminClient
        .from('message_attachments')
        .select('id, message_id, file_name, mime_type, size_bytes, object_path, created_at')
        .eq('conversation_id', conversationId);

      const attachByMsg = new Map<string, Array<Record<string, unknown>>>();
      for (const att of attachRows ?? []) {
        const key = String((att as { message_id: string }).message_id);
        const list = attachByMsg.get(key) ?? [];
        list.push(att as Record<string, unknown>);
        attachByMsg.set(key, list);
      }

      messages = (msgRows ?? []).map((row) => ({
        ...(row as Record<string, unknown>),
        attachments: attachByMsg.get(String((row as { id: string }).id)) ?? [],
      }));
    }

    const includeArchived = shouldIncludeArchivedTest(context.request.url, actor.role);
    const segregated = !includeArchived && actor.role === 'admin'
      ? await loadSegregatedTestSets(adminClient)
      : null;

    const visibleConversations = segregated
      ? (conversations ?? []).filter(
          (c: { id?: unknown; client_id?: unknown }) =>
            !isSegregatedRecord('conversation', c.id, segregated) &&
            !isSegregatedUser(c.client_id, null, segregated),
        )
      : (conversations ?? []);

    return jsonResponse(
      {
        ok: true,
        conversations: visibleConversations,
        messages,
      },
      200,
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<{
    conversationId?: unknown;
    clientId?: unknown;
    projectId?: unknown;
    subject?: unknown;
    body?: unknown;
    attachments?: unknown;
  }>(context.request, 32768);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const messageBody = cleanMultiLine(bodyRes.data.body, 5000);
  if (messageBody.length < 1) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Message body cannot be empty.', correlationId);
  }

  let conversationId = isUuid(bodyRes.data.conversationId) ? bodyRes.data.conversationId : null;
  let projectId: string | null = null;
  const subject = cleanSingleLine(bodyRes.data.subject, 160) || 'Project & Service Conversation';
  let targetClientId = actor.userId;

  if (conversationId) {
    const { data: existingConv } = await adminClient
      .from('conversations')
      .select('id, client_id, subject')
      .eq('id', conversationId)
      .maybeSingle<{ id: string; client_id: string; subject: string }>();

    if (!existingConv) {
      return errorResponse(404, 'CONVERSATION_NOT_FOUND', 'Conversation not found.', correlationId);
    }
    if (actor.role !== 'admin' && existingConv.client_id !== actor.userId) {
      return errorResponse(403, 'FORBIDDEN', 'You cannot post into another client conversation.', correlationId);
    }
    targetClientId = existingConv.client_id;
  } else {
    if (actor.role === 'admin') {
      if (!isUuid(bodyRes.data.clientId)) {
        return errorResponse(400, 'VALIDATION_ERROR', 'Admin must specify a valid clientId.', correlationId);
      }
      targetClientId = bodyRes.data.clientId;
    }

    const projectRef = await validateClientReference(adminClient, 'projects', bodyRes.data.projectId, targetClientId);
    if (!projectRef.ok) {
      return errorResponse(
        projectRef.status === 400 && actor.role !== 'admin' ? 403 : projectRef.status,
        projectRef.status === 400 && actor.role !== 'admin' ? 'FORBIDDEN' : projectRef.code,
        projectRef.message,
        correlationId,
      );
    }
    projectId = projectRef.id;
  }

  // Validate every attachment before creating the message.
  const validatedAttachments: Array<{
    objectPath: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
  }> = [];

  if (bodyRes.data.attachments !== undefined) {
    if (!Array.isArray(bodyRes.data.attachments) || bodyRes.data.attachments.length > 5) {
      return errorResponse(400, 'INVALID_ATTACHMENTS', 'A maximum of five valid attachments is allowed.', correlationId);
    }

    for (const raw of bodyRes.data.attachments) {
      if (!raw || typeof raw !== 'object') {
        return errorResponse(400, 'INVALID_ATTACHMENT', 'Invalid attachment metadata.', correlationId);
      }

      const att = raw as Record<string, unknown>;
      const fileName = cleanSingleLine(att.fileName, 160);
      const mimeType = cleanSingleLine(att.mimeType, 100);
      const sizeBytes = att.sizeBytes;

      if (typeof att.objectPath !== 'string' || typeof sizeBytes !== 'number') {
        return errorResponse(400, 'INVALID_ATTACHMENT', 'Invalid attachment metadata.', correlationId);
      }

      const check = validateAttachmentMetadata({ fileName, mimeType, sizeBytes });
      if (!check.valid) {
        return errorResponse(400, 'INVALID_ATTACHMENT', check.reason, correlationId);
      }

      const objectPath = att.objectPath;
      const pathParts = objectPath.split('/');
      const filePart = pathParts[2] ?? '';
      const generatedNameMatch = filePart.match(
        /^([0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})-(.+)$/i,
      );

      if (
        pathParts.length !== 3 ||
        pathParts[0] !== targetClientId ||
        pathParts[1] !== conversationId ||
        !generatedNameMatch ||
        generatedNameMatch[2] !== check.sanitizedName
      ) {
        return errorResponse(400, 'INVALID_ATTACHMENT_PATH', 'Attachment storage path is invalid.', correlationId);
      }

      const { data: storedFiles, error: storageError } = await adminClient.storage
        .from('message-attachments')
        .list(`${targetClientId}/${conversationId}`, {
          search: filePart,
          limit: 10,
        });

      if (storageError) {
        return errorResponse(500, 'ATTACHMENT_VERIFY_FAILED', 'Unable to verify uploaded attachment.', correlationId);
      }

      const storedFile = storedFiles?.find(
        (file) => file.name === filePart && file.id !== null,
      );

      if (!storedFile) {
        return errorResponse(400, 'ATTACHMENT_NOT_UPLOADED', 'Attachment upload could not be verified.', correlationId);
      }

      const storedSize = Number(storedFile.metadata?.size);
      const storedMimeType = typeof storedFile.metadata?.mimetype === 'string'
        ? storedFile.metadata.mimetype.toLowerCase()
        : '';

      if (
        !Number.isFinite(storedSize) ||
        storedSize !== sizeBytes ||
        storedMimeType !== mimeType.toLowerCase()
      ) {
        return errorResponse(400, 'ATTACHMENT_METADATA_MISMATCH', 'Uploaded attachment metadata does not match the submitted file.', correlationId);
      }

      validatedAttachments.push({
        objectPath,
        fileName: check.sanitizedName,
        mimeType: mimeType.toLowerCase(),
        sizeBytes,
      });
    }
  }

  const { data: insertedMessage, error: insertErr } = await adminClient.rpc('deliver_portal_message', {
    p_actor_id: actor.userId, p_client_id: targetClientId, p_conversation_id: conversationId,
    p_project_id: projectId, p_subject: subject, p_body: messageBody, p_attachments: validatedAttachments,
  });

  if (insertErr || !isUuid(insertedMessage?.id) || !isUuid(insertedMessage.conversation_id)) {
    return errorResponse(500, 'MESSAGE_SEND_FAILED', 'Unable to deliver message.', correlationId);
  }
  conversationId = insertedMessage.conversation_id;

  const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
  if (actor.role === 'admin') {
    const { data: clientProfile } = await adminClient
      .from('profiles')
      .select('email, full_name')
      .eq('id', targetClientId)
      .maybeSingle<{ email: string; full_name: string }>();

    if (clientProfile?.email) {
      await sendNewMessageNotification({
        env: context.env,
        recipientEmail: clientProfile.email,
        recipientName: clientProfile.full_name || 'Client',
        senderDisplayName: 'ALGOTECH Engineering',
        conversationTitle: cleanSingleLine(bodyRes.data.subject, 120) || 'ALGOTECH Portal',
        previewText: messageBody,
        portalUrl: `${portalBase}/client/messages`,
        correlationId,
      });
    }
  }

  return jsonResponse({ ok: true, message: insertedMessage, conversationId }, 201, correlationId);
}
