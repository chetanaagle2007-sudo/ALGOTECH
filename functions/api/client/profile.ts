import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  jsonResponse,
  parseJsonBody,
} from '../../_lib/http.ts';
import {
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

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { actor, adminClient } = auth;

  if (method === 'GET') {
    const { data: profile, error } = await adminClient
      .from('profiles')
      .select('id, email, full_name, company_name, phone, country, timezone, created_at, updated_at')
      .eq('id', actor.userId)
      .maybeSingle();

    if (error) {
      return errorResponse(500, 'PROFILE_LOAD_FAILED', 'Unable to load your profile.', correlationId);
    }

    return jsonResponse(
      {
        ok: true,
        profile: profile ?? {
          id: actor.userId,
          email: actor.email,
          full_name: actor.fullName,
          company_name: '',
          phone: '',
          country: '',
          timezone: 'Asia/Kolkata',
        },
        role: actor.role,
      },
      200,
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<{
    fullName?: unknown;
    companyName?: unknown;
    phone?: unknown;
    country?: unknown;
    timezone?: unknown;
  }>(context.request, 8192);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const fullName = cleanSingleLine(bodyRes.data.fullName, 120);
  if (fullName.length < 2) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Full name must be at least 2 characters.', correlationId);
  }

  const updates = {
    full_name: fullName,
    company_name: cleanSingleLine(bodyRes.data.companyName, 140),
    phone: cleanSingleLine(bodyRes.data.phone, 40),
    country: cleanSingleLine(bodyRes.data.country, 100),
    timezone: cleanSingleLine(bodyRes.data.timezone, 64) || 'Asia/Kolkata',
  };

  const { data: updated, error: updateErr } = await adminClient
    .from('profiles')
    .update(updates)
    .eq('id', actor.userId)
    .select('id, email, full_name, company_name, phone, country, timezone, updated_at')
    .single();

  if (updateErr) {
    return errorResponse(500, 'PROFILE_UPDATE_FAILED', 'Unable to update your profile.', correlationId);
  }

  return jsonResponse({ ok: true, profile: updated }, 200, correlationId);
}
