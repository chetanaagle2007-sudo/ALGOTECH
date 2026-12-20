import { outboundPaused } from '../../_lib/outbound.ts';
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
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';
import { stripWrappingQuotes } from '../emailService.ts';
import { sendContactEnquiry, sendQuoteEnquiry } from '../emailNotifications.ts';
import { paymentEmailOutcome } from '../../_lib/paymentEmailOutbox.ts';
import { requestClientInvitation } from '../../_lib/clientInvitation.ts';
import {
  isSegregatedRecord,
  isSegregatedUser,
  loadSegregatedTestSets,
  shouldIncludeArchivedTest,
} from '../../_lib/testDataSegregation.ts';

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  const method = context.request.method;
  if (method !== 'GET' && method !== 'PATCH' && method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET, PATCH and POST are accepted.', correlationId, {
      Allow: 'GET, PATCH, POST',
    });
  }

  const auth = await requireAuth(context, correlationId, { requireAdmin: true });
  if (!auth.ok) return auth.response;

  if (method === 'POST') {
    const action = new URL(context.request.url).searchParams.get('action');
    if (action === 'invite-client') return requestClientInvitation(context, auth.adminClient, auth.actor.userId, correlationId);
    if (action !== 'dispatch-email') {
      return errorResponse(400, 'INVALID_ACTION', 'Unsupported enquiry action.', correlationId);
    }
    if (outboundPaused(context.env) || context.env.ENQUIRY_EMAIL_DISPATCH_ENABLED !== 'true' ||
        !stripWrappingQuotes(context.env.BREVO_API_KEY) || !stripWrappingQuotes(context.env.CONTACT_SENDER_EMAIL) ||
        !stripWrappingQuotes(context.env.CONTACT_RECIPIENT_EMAIL)) {
      return errorResponse(503, 'ENQUIRY_EMAIL_DISABLED', 'Enquiry email dispatch is disabled.', correlationId);
    }
    const { data: job, error } = await auth.adminClient.rpc('claim_enquiry_email');
    if (error) return errorResponse(503, 'ENQUIRY_EMAIL_REVIEW_REQUIRED', 'Unable to claim an enquiry email.', correlationId);
    if (!job) return jsonResponse({ ok: true, outcome: 'empty' }, 200, correlationId);
    const e = job.enquiry;
    let outcome: ReturnType<typeof paymentEmailOutcome> = 'review';
    let messageId: string | null = null;
    try {
      const base = { fullName: e.full_name, email: e.email, companyName: e.company_name, submittedAtIso: e.created_at };
      const result = e.form_type === 'quote'
        ? await sendQuoteEnquiry({ env: context.env, correlationId, data: {
          ...base, country: e.country, serviceRequired: e.service_required, projectTitle: e.subject_or_title,
          projectDescription: e.details, currency: e.currency || 'INR', estimatedBudget: e.budget_range,
          expectedTimeline: e.expected_timeline, additionalRequirements: e.additional_requirements,
        } })
        : await sendContactEnquiry({ env: context.env, correlationId, data: {
          ...base, subject: e.subject_or_title, message: e.details,
        } });
      outcome = paymentEmailOutcome(result);
      if (outcome === 'accepted') messageId = result.messageId ?? null;
    } catch {
      // Review ambiguous attempts before issuing another provider request.
    }
    const { data: finished, error: finishError } = await auth.adminClient.rpc('finish_enquiry_email', {
      p_claim_id: job.claimId, p_outcome: outcome, p_message_id: messageId,
    });
    if (finishError || finished !== true) return errorResponse(503, 'ENQUIRY_EMAIL_REVIEW_REQUIRED', 'Unable to record delivery outcome.', correlationId);
    return jsonResponse({ ok: true, outcome }, 200, correlationId);
  }

  if (method === 'GET') {
    const { limit, offset } = getPaginationParams(context.request.url);
    const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
    const segregated = !includeArchived ? await loadSegregatedTestSets(auth.adminClient) : null;
    if (new URL(context.request.url).searchParams.get('view') === 'email-outbox') {
      const { data, error } = await auth.adminClient.from('enquiry_email_outbox')
        .select('enquiry_id,queued_at,claimed_at,attempts,next_attempt_at,review_required,accepted_at,provider_message_id')
        .order('queued_at', { ascending: false }).order('enquiry_id').range(offset, offset + limit - 1);
      if (error) return errorResponse(500, 'ENQUIRY_EMAIL_LOAD_FAILED', 'Unable to load enquiry delivery records.', correlationId);
      const deliveries = segregated
        ? (data ?? []).filter((d: { enquiry_id?: unknown }) => !isSegregatedRecord('enquiry', d.enquiry_id, segregated))
        : (data ?? []);
      return jsonResponse({ ok: true, deliveries }, 200, correlationId);
    }
    const { data, error, count } = await auth.adminClient
      .from('enquiries')
      .select('*, invitation:enquiry_client_invitations(status,invited_user_id)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .order('id')
      .range(offset, offset + limit - 1);

    if (error) {
      return errorResponse(500, 'ENQUIRIES_LOAD_FAILED', 'Unable to load enquiries.', correlationId);
    }

    const enquiries = segregated
      ? (data ?? []).filter(
          (e: { id?: unknown; client_id?: unknown; email?: unknown }) =>
            !isSegregatedRecord('enquiry', e.id, segregated) &&
            !isSegregatedUser(e.client_id, e.email, segregated),
        )
      : (data ?? []);

    return jsonResponse(
      { ok: true, enquiries, total: segregated ? enquiries.length : (count ?? 0) },
      200,
      correlationId,
    );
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

  let status: string | null = null;
  if (typeof bodyRes.data.status === 'string') {
    const nextStatus = cleanSingleLine(bodyRes.data.status, 30);
    if (!['new', 'under_review', 'converted', 'archived'].includes(nextStatus)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported enquiry status.', correlationId);
    }
    status = nextStatus;
  }
  const clientId = bodyRes.data.clientId;
  if (clientId !== undefined && !isUuid(clientId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid clientId is required.', correlationId);
  }

  if (!status && !clientId) {
    return errorResponse(400, 'NO_CHANGES', 'No valid updates provided.', correlationId);
  }

  const { data: result, error } = await auth.adminClient.rpc('update_portal_enquiry', {
    p_actor_id: auth.actor.userId, p_enquiry_id: enquiryId, p_status: status, p_client_id: clientId ?? null,
  });
  if (!error && result?.code === 'NOT_FOUND') return errorResponse(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.', correlationId);
  if (!error && ['CLIENT_MISMATCH', 'CLIENT_REQUIRED'].includes(result?.code)) {
    return errorResponse(409, result.code, 'Choose the existing client account with this enquiry email.', correlationId);
  }
  if (error?.code === '23514' && status === 'converted') {
    return errorResponse(409, 'CLIENT_VERIFICATION_REQUIRED', 'The client must confirm the matching email before conversion.', correlationId);
  }
  if (error || result?.code !== 'UPDATED') {
    return errorResponse(500, 'ENQUIRY_UPDATE_FAILED', 'Unable to update enquiry.', correlationId);
  }

  return jsonResponse({ ok: true, enquiry: result.enquiry }, 200, correlationId);
}
