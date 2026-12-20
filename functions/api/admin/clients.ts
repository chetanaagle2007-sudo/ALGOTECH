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
import {
  isSegregatedUser,
  loadSegregatedTestSets,
  shouldIncludeArchivedTest,
} from '../../_lib/testDataSegregation.ts';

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
    const [{ data: profiles, error, count }, { data: roles }] = await Promise.all([
      auth.adminClient
        .from('profiles')
        .select('id, email, full_name, company_name, phone, country, timezone, created_at', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1),
      auth.adminClient.from('user_roles').select('user_id, role'),
    ]);

    if (error) {
      return errorResponse(500, 'CLIENTS_LOAD_FAILED', 'Unable to load client accounts.', correlationId);
    }

    const roleMap = new Map<string, string>();
    for (const r of roles ?? []) {
      roleMap.set(String((r as { user_id: string }).user_id), String((r as { role: string }).role));
    }

    const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
    const segregated = !includeArchived ? await loadSegregatedTestSets(auth.adminClient) : null;

    const enriched = (profiles ?? [])
      .filter((p) => {
        if (!segregated) return true;
        const row = p as { id?: unknown; email?: unknown };
        return !isSegregatedUser(row.id, row.email, segregated);
      })
      .map((p) => ({
        ...(p as Record<string, unknown>),
        role: roleMap.get(String((p as { id: string }).id)) || 'client',
      }));

    return jsonResponse(
      { ok: true, clients: enriched, total: segregated ? enriched.length : (count ?? 0) },
      200,
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<{
    clientId?: unknown;
    fullName?: unknown;
    companyName?: unknown;
    country?: unknown;
  }>(context.request, 8192);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  if (!isUuid(bodyRes.data.clientId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid clientId is required.', correlationId);
  }

  const updates: Record<string, string> = {};
  if (typeof bodyRes.data.fullName === 'string') updates.full_name = cleanSingleLine(bodyRes.data.fullName, 120);
  if (typeof bodyRes.data.companyName === 'string') updates.company_name = cleanSingleLine(bodyRes.data.companyName, 140);
  if (typeof bodyRes.data.country === 'string') updates.country = cleanSingleLine(bodyRes.data.country, 100);

  if (Object.keys(updates).length === 0) {
    return errorResponse(400, 'NO_CHANGES', 'No valid profile fields provided.', correlationId);
  }

  const { data: updated, error } = await auth.adminClient
    .from('profiles')
    .update(updates)
    .eq('id', bodyRes.data.clientId)
    .select('*')
    .single();

  if (error || !updated) {
    return errorResponse(500, 'CLIENT_UPDATE_FAILED', 'Unable to update client profile.', correlationId);
  }

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: 'client_profile_updated',
    targetType: 'profiles',
    targetId: bodyRes.data.clientId,
    metadata: updates,
  });

  return jsonResponse({ ok: true, client: updated }, 200, correlationId);
}
