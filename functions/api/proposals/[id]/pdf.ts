import { buildProposalPdfBytes } from '../../../../shared/pdfDocument.ts';
import {
  errorResponse,
  generateCorrelationId,
  isUuid,
  pdfResponse,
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

  const { data: proposal } = await auth.adminClient
    .from('proposals')
    .select('*')
    .eq('id', proposalId)
    .maybeSingle<{
      id: string;
      client_id: string;
      current_version: number;
      title: string;
      overview: string;
      scope_of_work: string;
      deliverables: string[];
      technologies: string[];
      currency: string;
      subtotal_minor: number;
      discount_minor: number;
      tax_minor: number;
      total_minor: number;
      advance_amount_minor: number;
      payment_terms: string;
      estimated_delivery: string;
      conditions: string;
      expires_at: string | null;
      accepted_at: string | null;
      status: string;
    }>();

  if (!proposal) {
    return errorResponse(404, 'PROPOSAL_NOT_FOUND', 'Proposal not found.', correlationId);
  }

  if (auth.actor.role !== 'admin' && (proposal.client_id !== auth.actor.userId || proposal.status === 'draft')) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized PDF download.', correlationId);
  }

  const [{ data: items, error: itemsError }, { data: milestones, error: milestonesError }, { data: client, error: clientError }] = await Promise.all([
    auth.adminClient
      .from('proposal_items')
      .select('title, quantity, unit_amount_minor, line_total_minor')
      .eq('proposal_id', proposal.id)
      .eq('version', proposal.current_version)
      .order('sort_order', { ascending: true }),
    auth.adminClient
      .from('proposal_milestones')
      .select('title, deliverable, amount_minor, due_offset_days')
      .eq('proposal_id', proposal.id)
      .eq('version', proposal.current_version)
      .order('sort_order', { ascending: true }),
    auth.adminClient
      .from('profiles')
      .select('full_name, email, company_name')
      .eq('id', proposal.client_id)
      .maybeSingle<{ full_name: string; email: string; company_name: string }>(),
  ]);

  if (itemsError || milestonesError || clientError) {
    return errorResponse(503, 'PDF_DATA_UNAVAILABLE', 'Unable to load the complete document. Please retry.', correlationId);
  }

  const bytes = buildProposalPdfBytes({
    id: proposal.id,
    title: proposal.title,
    version: proposal.current_version,
    status: proposal.status,
    clientName: client?.full_name || 'Client',
    clientEmail: client?.email || '',
    companyName: client?.company_name || undefined,
    overview: proposal.overview,
    scopeOfWork: proposal.scope_of_work,
    deliverables: proposal.deliverables ?? [],
    technologies: proposal.technologies ?? [],
    currency: proposal.currency,
    subtotalMinor: Number(proposal.subtotal_minor),
    discountMinor: Number(proposal.discount_minor),
    taxMinor: Number(proposal.tax_minor),
    totalMinor: Number(proposal.total_minor),
    advanceAmountMinor: Number(proposal.advance_amount_minor),
    paymentTerms: proposal.payment_terms,
    estimatedDelivery: proposal.estimated_delivery,
    conditions: proposal.conditions,
    expiresAt: proposal.expires_at,
    acceptedAt: proposal.accepted_at,
    items: (items ?? []).map((item) => ({
      title: String(item.title),
      quantity: Number(item.quantity),
      unitAmountMinor: Number(item.unit_amount_minor),
      lineTotalMinor: Number(item.line_total_minor),
    })),
    milestones: (milestones ?? []).map((m) => ({
      title: String(m.title),
      deliverable: String(m.deliverable || ''),
      amountMinor: Number(m.amount_minor),
      dueOffsetDays: m.due_offset_days == null ? null : Number(m.due_offset_days),
    })),
  });

  return pdfResponse(bytes, `ALGOTECH-Proposal-v${proposal.current_version}-${proposal.id.slice(0, 8)}.pdf`, correlationId);
}
