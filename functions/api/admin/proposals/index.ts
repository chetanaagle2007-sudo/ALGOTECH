import { formatMinorCurrency, SUPPORTED_CURRENCIES } from '../../../../shared/platform.ts';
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

interface ProposalItemPayload {
  title?: unknown;
  description?: unknown;
  quantity?: unknown;
  unitAmountMinor?: unknown;
}

interface ProposalMilestonePayload {
  title?: unknown;
  description?: unknown;
  deliverable?: unknown;
  dueOffsetDays?: unknown;
  amountMinor?: unknown;
}

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 65536);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const data = bodyRes.data;
  const clientId = data.clientId;
  if (!isUuid(clientId)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Valid clientId is required.', correlationId);
  }

  const title = cleanSingleLine(data.title, 180);
  const overview = cleanMultiLine(data.overview, 4000);
  const scopeOfWork = cleanMultiLine(data.scopeOfWork, 8000);
  const paymentTerms = cleanMultiLine(data.paymentTerms, 1500) || 'Advance upon acceptance; balance on delivery.';
  const estimatedDelivery = cleanSingleLine(data.estimatedDelivery, 120);
  const conditions = cleanMultiLine(data.conditions, 3000);
  const currencyRaw = cleanSingleLine(data.currency, 3).toUpperCase() || 'INR';
  const currency = (SUPPORTED_CURRENCIES as readonly string[]).includes(currencyRaw) ? currencyRaw : null;

  if (!currency || title.length < 3 || overview.length < 10 || scopeOfWork.length < 10 || !estimatedDelivery) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Title, overview, scope of work, supported currency, and estimated delivery are required.',
      correlationId,
    );
  }

  const rawItems = Array.isArray(data.items) ? (data.items as ProposalItemPayload[]) : [];
  if (rawItems.length === 0) {
    return errorResponse(400, 'VALIDATION_ERROR', 'At least one pricing line item is required.', correlationId);
  }

  const normalizedItems = rawItems.slice(0, 50).map((item, idx) => {
    const qty = Math.max(1, Math.trunc(Number(item.quantity ?? 1)));
    const unitMinor = Math.max(0, Math.trunc(Number(item.unitAmountMinor ?? 0)));
    return {
      sort_order: idx,
      title: cleanSingleLine(item.title, 160) || `Item ${idx + 1}`,
      description: cleanMultiLine(item.description, 600),
      quantity: qty,
      unit_amount_minor: unitMinor,
      line_total_minor: qty * unitMinor,
    };
  });

  const subtotalMinor = normalizedItems.reduce((sum, item) => sum + item.line_total_minor, 0);
  const discountMinor = Math.min(subtotalMinor, Math.max(0, Math.trunc(Number(data.discountMinor ?? 0))));
  const taxRateBps = Math.min(5000, Math.max(0, Math.trunc(Number(data.taxRateBps ?? 0))));
  const taxableMinor = Math.max(0, subtotalMinor - discountMinor);
  const taxMinor = Math.round((taxableMinor * taxRateBps) / 10000);
  const totalMinor = taxableMinor + taxMinor;
  const advanceAmountMinor = Math.min(
    totalMinor,
    Math.max(0, Math.trunc(Number(data.advanceAmountMinor ?? 0))),
  );

  const sendNow = data.sendNow === true;
  const status = sendNow ? 'sent' : 'draft';

  const deliverables = Array.isArray(data.deliverables)
    ? data.deliverables.map((d) => cleanSingleLine(d, 200)).filter(Boolean).slice(0, 40)
    : [];
  const technologies = Array.isArray(data.technologies)
    ? data.technologies.map((t) => cleanSingleLine(t, 80)).filter(Boolean).slice(0, 30)
    : [];

  const expiresAt =
    typeof data.expiresAt === 'string' && data.expiresAt.trim()
      ? new Date(data.expiresAt).toISOString()
      : null;
  const enquiryId = isUuid(data.enquiryId) ? data.enquiryId : null;

  const { data: created, error: insertErr } = await auth.adminClient
    .from('proposals')
    .insert({
      client_id: clientId,
      enquiry_id: enquiryId,
      created_by: auth.actor.userId,
      current_version: 1,
      title,
      overview,
      scope_of_work: scopeOfWork,
      deliverables,
      technologies,
      currency,
      subtotal_minor: subtotalMinor,
      discount_minor: discountMinor,
      tax_rate_bps: taxRateBps,
      tax_minor: taxMinor,
      total_minor: totalMinor,
      advance_amount_minor: advanceAmountMinor,
      payment_terms: paymentTerms,
      estimated_delivery: estimatedDelivery,
      conditions,
      expires_at: expiresAt,
      status,
    })
    .select('*')
    .single();

  if (insertErr || !created) {
    return errorResponse(500, 'PROPOSAL_CREATE_FAILED', 'Unable to create proposal.', correlationId);
  }

  const proposalId = String((created as { id: string }).id);
  await auth.adminClient.from('proposal_items').insert(
    normalizedItems.map((item) => ({
      ...item,
      proposal_id: proposalId,
      version: 1,
    })),
  );

  const rawMilestones = Array.isArray(data.milestones) ? (data.milestones as ProposalMilestonePayload[]) : [];
  if (rawMilestones.length > 0) {
    await auth.adminClient.from('proposal_milestones').insert(
      rawMilestones.slice(0, 30).map((m, idx) => ({
        proposal_id: proposalId,
        version: 1,
        sort_order: idx,
        title: cleanSingleLine(m.title, 160) || `Milestone ${idx + 1}`,
        description: cleanMultiLine(m.description, 800),
        deliverable: cleanSingleLine(m.deliverable, 200),
        due_offset_days: m.dueOffsetDays != null ? Math.max(0, Math.trunc(Number(m.dueOffsetDays))) : null,
        amount_minor: Math.max(0, Math.trunc(Number(m.amountMinor ?? 0))),
      })),
    );
  }

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: sendNow ? 'proposal_created_and_sent' : 'proposal_draft_created',
    targetType: 'proposal',
    targetId: proposalId,
    metadata: { version: 1, totalMinor, currency },
  });

  if (sendNow) {
    await createNotificationRecord(auth.adminClient, {
      userId: clientId,
      type: 'proposal_received',
      title: `New Proposal Received: ${title}`,
      body: `Total: ${formatMinorCurrency(totalMinor, currency)}. Review scope and pricing in your portal.`,
      linkPath: `/client/proposals`,
      entityType: 'proposal',
      entityId: proposalId,
    });

    const { data: client } = await auth.adminClient
      .from('profiles')
      .select('email, full_name')
      .eq('id', clientId)
      .maybeSingle<{ email: string; full_name: string }>();

    if (client?.email) {
      const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
      await sendProposalNotification({
        env: context.env,
        recipientEmail: client.email,
        recipientName: client.full_name || 'Client',
        proposalTitle: title,
        version: 1,
        statusLabel: 'Sent for Review',
        summary: overview.slice(0, 260),
        portalUrl: `${portalBase}/client/proposals`,
        correlationId,
      });
    }
  }

  return jsonResponse({ ok: true, proposal: created }, 201, correlationId);
}
