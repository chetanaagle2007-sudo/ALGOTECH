import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
  recordAdminAuditLog,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  const method = context.request.method;
  if (method !== 'GET' && method !== 'PATCH') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and PATCH are accepted.', correlationId, {
      Allow: 'GET, PATCH',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  if (method === 'GET') {
    const { limit, offset } = getPaginationParams(context.request.url);
    const { data, error, count } = await auth.adminClient
      .from('enquiries')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) {
      return errorResponse(500, 'ENQUIRIES_LOAD_FAILED', 'Unable to load enquiries.', correlationId);
    }

    return jsonResponse({ ok: true, enquiries: data ?? [], total: count ?? 0 }, 200, correlationId);
  }

  const bodyRes = await parseJsonBody<{
    enquiryId?: unknown;
    status?: unknown;
    clientId?: unknown;
  }>(context.request, 4096);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const enquiryId = bodyRes.data.enquiryId;
  if (!isUuid(enquiryId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid enquiryId is required.', correlationId);
  }

  const updates: Record<string, unknown> = {};
  if (typeof bodyRes.data.status === 'string') {
    const nextStatus = cleanSingleLine(bodyRes.data.status, 30);
    if (!['new', 'under_review', 'converted', 'archived'].includes(nextStatus)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported enquiry status.', correlationId);
    }
    updates.status = nextStatus;
  }
  if (isUuid(bodyRes.data.clientId)) {
    updates.client_id = bodyRes.data.clientId;
  }

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid updates provided.', correlationId);
  }

  const { data: updated, error } = await auth.adminClient
    .from('enquiries')
    .update(updates)
    .eq('id', enquiryId)
    .select('*')
    .single();

  if (error || !updated) {
    return errorResponse(500, 'ENQUIRY_UPDATE_FAILED', 'Unable to update enquiry.', correlationId);
  }

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: 'enquiry_updated',
    targetType: 'enquiry',
    targetId: enquiryId,
    metadata: updates,
  });

  return jsonResponse({ ok: true, enquiry: updated }, 200, correlationId);
}
