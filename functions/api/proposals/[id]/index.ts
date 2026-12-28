import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  jsonResponse,
} from '../../../_lib/http.ts';
import {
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
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const proposalId = context.params?.id;
  if (!isUuid(proposalId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid proposal ID is required.', correlationId);
  }

  const { data: proposal, error } = await auth.adminClient
    .from('proposals')
    .select('*')
    .eq('id', proposalId)
    .maybeSingle<{
      id: string;
      client_id: string;
      current_version: number;
      status: string;
      [key: string]: unknown;
    }>();

  if (error || !proposal) {
    return errorResponse(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.', correlationId);
  }

  if (auth.actor.role !== 'admin' && (proposal.client_id !== auth.actor.userId || proposal.status === 'draft')) {
    return errorResponse(403, 'FORBIDDEN', 'You do not have access to this proposal.', correlationId);
  }

  if (auth.actor.role === 'client' && proposal.status === 'sent') {
    await auth.adminClient
      .from('proposals')
      .update({ status: 'viewed' })
      .eq('id', proposal.id);
    proposal.status = 'viewed';
  }

  const [{ data: items }, { data: milestones }, { data: acceptances }, { data: clientProfile }] = await Promise.all([
    auth.adminClient
      .from('proposal_items')
      .select('*')
      .eq('proposal_id', proposal.id)
      .eq('version', proposal.current_version)
      .order('sort_order', { ascending: true }),
    auth.adminClient
      .from('proposal_milestones')
      .select('*')
      .eq('proposal_id', proposal.id)
      .eq('version', proposal.current_version)
      .order('sort_order', { ascending: true }),
    auth.adminClient
      .from('proposal_acceptances')
      .select('id, proposal_version, decision, note, decided_at')
      .eq('proposal_id', proposal.id)
      .order('decided_at', { ascending: false }),
    auth.adminClient
      .from('profiles')
      .select('id, full_name, email, company_name')
      .eq('id', proposal.client_id)
      .maybeSingle(),
  ]);

  return jsonResponse(
    {
      ok: true,
      proposal,
      items: items ?? [],
      milestones: milestones ?? [],
      acceptances: acceptances ?? [],
      client: clientProfile ?? null,
    },
    200,
    correlationId,
  );
}
