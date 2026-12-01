import {
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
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
    const [{ data: agreements, error: agErr }, { data: billing }] = await Promise.all([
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

    if (agErr) {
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

  const agreementId = isUuid(bodyRes.data.agreementId) ? bodyRes.data.agreementId : null;
  const projectId = isUuid(bodyRes.data.projectId) ? bodyRes.data.projectId : null;
  const nowIso = new Date().toISOString();

  let saved: Record<string, unknown> | null = null;
  if (agreementId) {
    const { data, error } = await adminClient
      .from('nda_agreements')
      .update({
        signed_by_name: signedByName,
        status: 'acknowledged',
        acknowledged_at: nowIso,
      })
      .eq('id', agreementId)
      .eq('client_id', actor.userId)
      .select('*')
      .maybeSingle();

    if (error || !data) {
      return errorResponse(404, 'NDA_NOT_FOUND', 'Matching NDA agreement was not found.', correlationId);
    }
    saved = data as Record<string, unknown>;
  } else {
    if (projectId) {
      const { data: ownedProject } = await adminClient
        .from('projects')
        .select('id')
        .eq('id', projectId)
        .eq('client_id', actor.userId)
        .maybeSingle();
      if (!ownedProject) {
        return errorResponse(403, 'FORBIDDEN', 'You can only link NDAs to your own projects.', correlationId);
      }
    }

    const { data, error } = await adminClient
      .from('nda_agreements')
      .insert({
        client_id: actor.userId,
        project_id: projectId,
        title: 'Mutual Confidentiality & NDA Terms',
        terms_version: '2026.1',
        signed_by_name: signedByName,
        status: 'acknowledged',
        acknowledged_at: nowIso,
      })
      .select('*')
      .single();

    if (error || !data) {
      return errorResponse(500, 'NDA_SAVE_FAILED', 'Unable to record NDA acknowledgement.', correlationId);
    }
    saved = data as Record<string, unknown>;
  }

  const admins = await listAdminRecipientEmails(adminClient);
  await Promise.all(
    admins.map((admin) =>
      createNotificationRecord(adminClient, {
        userId: admin.userId,
        type: 'nda_acknowledged',
        title: `Confidentiality & NDA acknowledged by ${signedByName}`,
        body: `Mutual NDA terms (v2026.1) recorded cleanly.`,
        linkPath: '/admin/clients',
        entityType: 'nda_agreement',
        entityId: String(saved?.id ?? ''),
      }),
    ),
  );

  return jsonResponse({ ok: true, agreement: saved }, 200, correlationId);
}
