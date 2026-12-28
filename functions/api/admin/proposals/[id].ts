import { formatMinorCurrency } from '../../../../shared/platform.ts';
import { sendProposalNotification } from '../../emailNotifications.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from '../../../_lib/http.ts';
import {
  createNotificationRecord,
  recordAdminAuditLog,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';

export async function onRequest(
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'PATCH') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only PATCH requests are accepted.', correlationId, {
      Allow: 'PATCH',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const proposalId = context.params?.id;
  if (!isUuid(proposalId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid proposal ID is required.', correlationId);
  }

  const { data: existing } = await auth.adminClient
    .from('proposals')
    .select('*')
    .eq('id', proposalId)
    .maybeSingle<{
      id: string;
      client_id: string;
      title: string;
      overview: string;
      status: string;
      current_version: number;
      currency: string;
      total_minor: number;
    }>();

  if (!existing) {
    return errorResponse(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.', correlationId);
  }

  if (existing.status === 'accepted') {
    return errorResponse(
      409,
      'PROPOSAL_LOCKED',
      'Accepted proposals cannot be edited. Create a new revision proposal instead.',
      correlationId,
    );
  }

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 65536);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const body = bodyRes.data;
  const bumpVersion = existing.status !== 'draft' && body.bumpVersion !== false;
  const nextVersion = bumpVersion ? existing.current_version + 1 : existing.current_version;
  const nextStatus =
    body.sendNow === true
      ? 'sent'
      : cleanSingleLine(body.status, 30) || (existing.status === 'changes_requested' ? 'sent' : existing.status);

  const updates: Record<string, unknown> = {
    current_version: nextVersion,
    status: ['draft', 'sent', 'expired'].includes(nextStatus) ? nextStatus : existing.status,
  };

  if (typeof body.title === 'string' && cleanSingleLine(body.title, 180)) {
    updates.title = cleanSingleLine(body.title, 180);
  }
  if (typeof body.overview === 'string') {
    updates.overview = cleanMultiLine(body.overview, 4000);
  }
  if (typeof body.scopeOfWork === 'string') {
    updates.scope_of_work = cleanMultiLine(body.scopeOfWork, 8000);
  }
  if (typeof body.estimatedDelivery === 'string') {
    updates.estimated_delivery = cleanSingleLine(body.estimatedDelivery, 120);
  }
  if (typeof body.paymentTerms === 'string') {
    updates.payment_terms = cleanMultiLine(body.paymentTerms, 1500);
  }
  if (typeof body.conditions === 'string') {
    updates.conditions = cleanMultiLine(body.conditions, 3000);
  }

  const { data: updated, error: updateErr } = await auth.adminClient
    .from('proposals')
    .update(updates)
    .eq('id', proposalId)
    .select('*')
    .single();

  if (updateErr || !updated) {
    return errorResponse(500, 'PROPOSAL_UPDATE_FAILED', 'Unable to update proposal.', correlationId);
  }

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: bumpVersion ? 'proposal_version_bumped' : 'proposal_updated',
    targetType: 'proposal',
    targetId: proposalId,
    metadata: { nextVersion, status: updates.status },
  });

  if (updates.status === 'sent') {
    await createNotificationRecord(auth.adminClient, {
      userId: existing.client_id,
      type: 'proposal_updated',
      title: `Proposal Updated (v${nextVersion}): ${String(updates.title ?? existing.title)}`,
      body: `Total: ${formatMinorCurrency(existing.total_minor, existing.currency)}. Ready for your review.`,
      linkPath: '/client/proposals',
      entityType: 'proposal',
      entityId: proposalId,
    });

    const { data: client } = await auth.adminClient
      .from('profiles')
      .select('email, full_name')
      .eq('id', existing.client_id)
      .maybeSingle<{ email: string; full_name: string }>();

    if (client?.email) {
      const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
      await sendProposalNotification({
        env: context.env,
        recipientEmail: client.email,
        recipientName: client.full_name || 'Client',
        proposalTitle: String(updates.title ?? existing.title),
        version: nextVersion,
        statusLabel: 'Sent for Review',
        summary: String(updates.overview ?? existing.overview).slice(0, 240),
        portalUrl: `${portalBase}/client/proposals`,
        correlationId,
      });
    }
  }

  return jsonResponse({ ok: true, proposal: updated }, 200, correlationId);
}
