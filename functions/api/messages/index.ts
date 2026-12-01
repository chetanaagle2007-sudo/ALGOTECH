import { sendNewMessageNotification } from '../emailNotifications.ts';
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
  createNotificationRecord,
  listAdminRecipientEmails,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

interface AttachmentInput {
  objectPath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}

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

    return jsonResponse(
      {
        ok: true,
        conversations: conversations ?? [],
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

    const projectId = isUuid(bodyRes.data.projectId) ? bodyRes.data.projectId : null;
    if (projectId) {
      const { data: projectRow } = await adminClient
        .from('projects')
        .select('id, client_id')
        .eq('id', projectId)
        .maybeSingle<{ id: string; client_id: string }>();
      if (!projectRow || (actor.role !== 'admin' && projectRow.client_id !== actor.userId)) {
        return errorResponse(403, 'FORBIDDEN', 'Invalid or unauthorized project reference.', correlationId);
      }
    }

    const subject = cleanSingleLine(bodyRes.data.subject, 160) || 'Project & Service Conversation';
    const { data: createdConv, error: createErr } = await adminClient
      .from('conversations')
      .insert({
        client_id: targetClientId,
        project_id: projectId,
        subject,
        status: 'open',
        created_by: actor.userId,
        last_message_at: new Date().toISOString(),
      })
      .select('id, client_id, subject')
      .single<{ id: string; client_id: string; subject: string }>();

    if (createErr || !createdConv) {
      return errorResponse(500, 'CONVERSATION_CREATE_FAILED', 'Unable to start conversation.', correlationId);
    }
    conversationId = createdConv.id;
  }

  const nowIso = new Date().toISOString();
  const { data: insertedMessage, error: insertErr } = await adminClient
    .from('messages')
    .insert({
      conversation_id: conversationId,
      sender_id: actor.userId,
      sender_role: actor.role,
      body: messageBody,
    })
    .select('id, conversation_id, sender_id, sender_role, body, read_at, created_at')
    .single();

  if (insertErr || !insertedMessage) {
    return errorResponse(500, 'MESSAGE_SEND_FAILED', 'Unable to deliver message.', correlationId);
  }

  await adminClient.from('conversations').update({ last_message_at: nowIso }).eq('id', conversationId);

  if (Array.isArray(bodyRes.data.attachments) && bodyRes.data.attachments.length > 0) {
    const validAttachments = (bodyRes.data.attachments as AttachmentInput[])
      .slice(0, 5)
      .filter(
        (att) =>
          att &&
          typeof att.objectPath === 'string' &&
          att.objectPath.startsWith(`${targetClientId}/${conversationId}/`) &&
          typeof att.fileName === 'string' &&
          typeof att.mimeType === 'string' &&
          typeof att.sizeBytes === 'number',
      );

    if (validAttachments.length > 0) {
      await adminClient.from('message_attachments').insert(
        validAttachments.map((att) => ({
          message_id: String((insertedMessage as { id: string }).id),
          conversation_id: conversationId,
          uploader_id: actor.userId,
          object_path: att.objectPath,
          file_name: cleanSingleLine(att.fileName, 120),
          mime_type: cleanSingleLine(att.mimeType, 100),
          size_bytes: Math.trunc(att.sizeBytes),
        })),
      );
    }
  }

  const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
  if (actor.role === 'admin') {
    await createNotificationRecord(adminClient, {
      userId: targetClientId,
      type: 'new_message',
      title: 'New message from ALGOTECH',
      body: messageBody.slice(0, 140),
      linkPath: `/client/messages?conversationId=${conversationId}`,
      entityType: 'conversation',
      entityId: conversationId,
    });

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
  } else {
    const admins = await listAdminRecipientEmails(adminClient);
    await Promise.all(
      admins.map((admin) =>
        createNotificationRecord(adminClient, {
          userId: admin.userId,
          type: 'new_message',
          title: `New message from ${actor.fullName}`,
          body: messageBody.slice(0, 140),
          linkPath: `/admin/messages?conversationId=${conversationId}`,
          entityType: 'conversation',
          entityId: conversationId,
        }),
      ),
    );
  }

  return jsonResponse({ ok: true, message: insertedMessage, conversationId }, 201, correlationId);
}
