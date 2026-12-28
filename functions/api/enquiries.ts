import { isSafeEmailAddress } from './emailService.ts';
import { hmacSha256Hex } from '../_lib/razorpay.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  jsonResponse,
  parseJsonBody,
} from '../_lib/http.ts';
import {
  createSupabaseAdminClient,
  hasSupabaseServerConfig,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../_lib/supabase.ts';

const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP']);
const ALLOWED_SERVICES = new Set([
  'Website Development', 'Web Application', 'Mobile Application', 'Custom Software', 'AI & Automation',
  'E-commerce', 'UI/UX Design', 'Cloud Solutions', 'Other',
]);

export async function onRequest(
  context: { request: Request; env: PlatformEnv } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
    });
  }

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 32768);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const body = bodyRes.data;
  const formType = body.formType ?? 'contact';
  if (formType !== 'contact' && formType !== 'quote') {
    return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported enquiry type.', correlationId);
  }
  if (typeof body.websiteHp === 'string' && body.websiteHp.trim()) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Invalid enquiry submission.', correlationId);
  }
  if (typeof body.elapsedMs === 'number' && body.elapsedMs < 1200) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Invalid enquiry submission.', correlationId);
  }

  // Optional authentication: if caller passes Bearer token, link verified client_id
  let authenticatedClientId: string | null = null;
  let defaultEmail = cleanSingleLine(body.email, 180);
  let defaultName = cleanSingleLine(body.fullName, 120);

  if (context.request.headers.get('authorization') || context.authResolver) {
    const auth = await requireAuth(context, correlationId);
    if (!auth.ok) return auth.response;
    authenticatedClientId = auth.actor.userId;
    if (!defaultEmail) defaultEmail = auth.actor.email;
    if (!defaultName) defaultName = auth.actor.fullName;
  }

  if (defaultName.length < 2 || !isSafeEmailAddress(defaultEmail) ||
      (typeof body.email === 'string' && /[\r\n]/.test(body.email))) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Valid name and email address are required.', correlationId);
  }

  const companyName = cleanSingleLine(body.companyName, 140);
  const country = cleanSingleLine(body.country, 100);
  const serviceRequired = cleanSingleLine(body.serviceRequired, 120);
  const subjectOrTitle = cleanSingleLine(body.subject ?? body.projectTitle, 180);
  const details = cleanMultiLine(body.message ?? body.projectDescription, 5000);
  const currencyRaw = cleanSingleLine(body.currency, 10).toUpperCase();
  const currency = ALLOWED_CURRENCIES.has(currencyRaw) ? currencyRaw : null;
  const budgetRange = cleanSingleLine(body.estimatedBudget, 80);
  const expectedTimeline = cleanSingleLine(body.expectedTimeline, 80);
  const additionalRequirements = cleanMultiLine(body.additionalRequirements, 3000);
  if (formType === 'quote' && ((serviceRequired && !ALLOWED_SERVICES.has(serviceRequired)) || (currencyRaw && !currency))) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Unsupported service or currency.', correlationId);
  }

  if (subjectOrTitle.length < 3 || details.length < 15) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Subject/title (min 3 chars) and detailed description (min 15 chars) are required.',
      correlationId,
    );
  }

  const adminClient = context.supabaseAdmin ?? (hasSupabaseServerConfig(context.env) ? createSupabaseAdminClient(context.env) : null);
  const rateSecret = context.env.ENQUIRY_RATE_LIMIT_SECRET?.trim();
  if (!adminClient || !rateSecret || rateSecret.length < 32) {
    return errorResponse(503, 'INTEGRATION_NOT_CONFIGURED', 'Enquiry recording is temporarily unavailable.', correlationId);
  }

  const network = context.request.headers.get('CF-Connecting-IP')?.trim() ?? '';
  const requester = authenticatedClientId ? `user:${authenticatedClientId}`
    : `network:${/^[a-f0-9:.]{3,45}$/i.test(network) ? network : 'unknown'}`;
  try {
    const { data, error } = await adminClient.rpc('submit_portal_enquiry', {
      p_actor_id: authenticatedClientId,
      p_scope_key: await hmacSha256Hex(rateSecret, requester),
      p_enquiry: {
        form_type: formType,
        full_name: defaultName,
        email: defaultEmail,
        company_name: companyName,
        country,
        service_required: serviceRequired,
        subject_or_title: subjectOrTitle,
        details,
        currency,
        budget_range: budgetRange,
        expected_timeline: expectedTimeline,
        additional_requirements: additionalRequirements,
        correlation_id: correlationId,
      },
    });
    if (!error && data?.code === 'RATE_LIMITED') {
      return errorResponse(429, 'RATE_LIMITED', 'Please wait before sending another enquiry.', correlationId, { 'Retry-After': '60' });
    }
    if (!error && ['RECORDED', 'DUPLICATE'].includes(data?.code)) {
      return jsonResponse({ ok: true, message: 'Your enquiry has been recorded.' },
        data.code === 'RECORDED' ? 201 : 200, correlationId);
    }
  } catch {
    // Only confirmed database outcomes can acknowledge submissions.
  }
  return errorResponse(503, 'ENQUIRY_SAVE_FAILED', 'Unable to confirm your enquiry was recorded.', correlationId);
}
