import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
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

  if (method !== 'GET' && method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET and POST are accepted.', correlationId, {
      Allow: 'GET, POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { actor, adminClient } = auth;

  if (method === 'GET') {
    const [{ data: agreements, error: agErr }, { data: billing, error: billingError }] = await Promise.all([
      adminClient
        .from('nda_agreements')
        .select('id, project_id, title, terms_version, signed_by_name, status, acknowledged_at, created_at')
        .eq('client_id', actor.userId)
        .order('created_at', { ascending: false }),
      adminClient
        .from('billing_settings')
        .select(
          'business_display_name, cancellation_policy, refund_policy, ip_ownership_terms, confidentiality_terms, support_email',
        )
        .eq('id', 'default')
        .maybeSingle(),
    ]);

    if (agErr || billingError) {
      return errorResponse(500, 'TRUST_LOAD_FAILED', 'Unable to load trust and NDA records.', correlationId);
    }

    return jsonResponse(
      {
        ok: true,
        agreements: agreements ?? [],
        policies: billing ?? null,
      },
      200,
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<{
    agreementId?: unknown;
    signedByName?: unknown;
    projectId?: unknown;
  }>(context.request, 8192);

  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const signedByName = cleanSingleLine(bodyRes.data.signedByName, 120);
  if (signedByName.length < 2) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Typed full name is required to acknowledge NDA terms.', correlationId);
  }

  const agreementId = bodyRes.data.agreementId ?? null;
  const projectId = bodyRes.data.projectId ?? null;
  if ((agreementId !== null && !isUuid(agreementId)) || (projectId !== null && !isUuid(projectId))) {
    return errorResponse(400, 'INVALID_NDA_REFERENCE', 'Valid agreement and project IDs are required.', correlationId);
  }
  const { data: agreement, error } = await adminClient.rpc('acknowledge_portal_nda', {
    p_actor_id: actor.userId, p_agreement_id: agreementId, p_project_id: projectId, p_name: signedByName,
  });
  if (error?.code === '42501') {
    return errorResponse(403, 'FORBIDDEN', 'You cannot acknowledge terms for this project.', correlationId);
  }
  if (error) return errorResponse(500, 'NDA_SAVE_FAILED', 'Unable to record NDA acknowledgement.', correlationId);
  if (!agreement) return errorResponse(404, 'NDA_NOT_FOUND', 'Matching NDA agreement was not found.', correlationId);
  return jsonResponse({ ok: true, agreement }, 200, correlationId);
}
