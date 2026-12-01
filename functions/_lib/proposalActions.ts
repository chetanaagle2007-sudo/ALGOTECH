import { formatMinorCurrency } from '../../shared/platform.ts';
import { sendProposalNotification } from '../api/emailNotifications.ts';
import {
  cleanMultiLine,
  errorResponse,
  isUuid,
  jsonResponse,
  parseJsonBody,
} from './http.ts';
import {
  createNotificationRecord,
  listAdminRecipientEmails,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from './supabase.ts';

export async function handleProposalDecision(
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
  correlationId: string,
  decision: 'accepted' | 'rejected' | 'changes_requested',
): Promise<Response> {
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const proposalId = context.params?.id;
  if (!isUuid(proposalId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid proposal ID is required.', correlationId);
  }

  const bodyRes = await parseJsonBody<{ version?: unknown; note?: unknown }>(context.request, 8192);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const expectedVersion = Number(bodyRes.data.version);
  if (!Number.isInteger(expectedVersion) || expectedVersion < 1) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Exact proposal version integer is required.', correlationId);
  }

  const note = cleanMultiLine(bodyRes.data.note, 2000);
  if ((decision === 'rejected' || decision === 'changes_requested') && note.length < 5) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Please provide a brief note explaining your decision or requested modifications.',
      correlationId,
    );
  }

  const { data: existing } = await auth.adminClient
    .from('proposals')
    .select('id, client_id, title, current_version, status, expires_at, currency, total_minor')
    .eq('id', proposalId)
    .maybeSingle<{
      id: string;
      client_id: string;
      title: string;
      current_version: number;
      status: string;
      expires_at: string | null;
      currency: string;
      total_minor: number;
    }>();

  if (!existing) {
    return errorResponse(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.', correlationId);
  }
  if (existing.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Only the owning client can respond to this proposal.', correlationId);
  }
  if (!['sent', 'viewed', 'changes_requested'].includes(existing.status)) {
    return errorResponse(
      409,
      'PROPOSAL_INVALID_STATE',
      `Proposal in status "${existing.status}" cannot be modified.`,
      correlationId,
    );
  }
  if (existing.current_version !== expectedVersion) {
    return errorResponse(
      409,
      'PROPOSAL_VERSION_MISMATCH',
      `Proposal version changed to v${existing.current_version}. Please review the latest version first.`,
      correlationId,
    );
  }
  if (decision === 'accepted' && existing.expires_at && new Date(existing.expires_at).getTime() < Date.now()) {
    return errorResponse(409, 'PROPOSAL_EXPIRED', 'This proposal has expired and cannot be accepted.', correlationId);
  }

  const { data: updated, error: rpcErr } = await auth.adminClient.rpc('respond_to_proposal_version', {
    p_proposal_id: proposalId,
    p_client_id: auth.actor.userId,
    p_expected_version: expectedVersion,
    p_decision: decision,
    p_note: note,
  });

  if (rpcErr || !updated) {
    return errorResponse(500, 'PROPOSAL_DECISION_FAILED', 'Unable to record proposal response.', correlationId);
  }

  const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
  const statusLabel =
    decision === 'accepted' ? 'Accepted' : decision === 'rejected' ? 'Rejected' : 'Changes Requested';

  const admins = await listAdminRecipientEmails(auth.adminClient);
  await Promise.all(
    admins.map(async (admin) => {
      await createNotificationRecord(auth.adminClient, {
        userId: admin.userId,
        type: `proposal_${decision}`,
        title: `Proposal ${statusLabel}: ${existing.title} (v${expectedVersion})`,
        body: `${auth.actor.fullName} responded (${statusLabel}) for ${formatMinorCurrency(existing.total_minor, existing.currency)}.`,
        linkPath: '/admin/proposals',
        entityType: 'proposal',
        entityId: proposalId,
      });

      if (admin.email) {
        await sendProposalNotification({
          env: context.env,
          recipientEmail: admin.email,
          proposalTitle: existing.title,
          version: expectedVersion,
          statusLabel,
          summary: note || `Client recorded "${statusLabel}" for v${expectedVersion}.`,
          portalUrl: `${portalBase}/admin/proposals`,
          correlationId,
        });
      }
    }),
  );

  return jsonResponse({ ok: true, proposal: updated }, 200, correlationId);
}
