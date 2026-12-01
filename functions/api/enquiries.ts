import { isSafeEmailAddress } from './emailService.ts';
import { sendContactEnquiry, sendQuoteEnquiry } from './emailNotifications.ts';
import {
  cleanMultiLine,
  cleanSingleLine,
  errorResponse,
  generateCorrelationId,
  jsonResponse,
  parseJsonBody,
} from '../_lib/http.ts';
import {
  createNotificationRecord,
  createSupabaseAdminClient,
  hasSupabaseServerConfig,
  listAdminRecipientEmails,
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../_lib/supabase.ts';

const ALLOWED_CURRENCIES = new Set(['INR', 'USD', 'EUR', 'GBP']);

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
  const formType = cleanSingleLine(body.formType, 20) === 'quote' ? 'quote' : 'contact';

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

  if (defaultName.length < 2 || !isSafeEmailAddress(defaultEmail)) {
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

  if (subjectOrTitle.length < 3 || details.length < 15) {
    return errorResponse(
      400,
      'VALIDATION_ERROR',
      'Subject/title (min 3 chars) and detailed description (min 15 chars) are required.',
      correlationId,
    );
  }

  const adminClient = context.supabaseAdmin ?? (hasSupabaseServerConfig(context.env) ? createSupabaseAdminClient(context.env) : null);
  let savedEnquiry: Record<string, unknown> | null = null;

  if (adminClient) {
    const { data, error } = await adminClient
      .from('enquiries')
      .insert({
        client_id: authenticatedClientId,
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
        status: 'new',
        correlation_id: correlationId,
      })
      .select('id, form_type, subject_or_title, status, created_at')
      .single();

    if (error) {
      return errorResponse(500, 'ENQUIRY_SAVE_FAILED', 'Unable to save your enquiry.', correlationId);
    }
    savedEnquiry = data as Record<string, unknown>;

    const admins = await listAdminRecipientEmails(adminClient);
    await Promise.all(
      admins.map((admin) =>
        createNotificationRecord(adminClient, {
          userId: admin.userId,
          type: 'new_enquiry',
          title: `New ${formType} enquiry: ${subjectOrTitle}`,
          body: `${defaultName} submitted a ${formType} enquiry.`,
          linkPath: '/admin/enquiries',
          entityType: 'enquiry',
          entityId: String(data.id),
        }),
      ),
    );
  }

  const submittedAtIso = new Date().toISOString();
  const emailResult =
    formType === 'quote'
      ? await sendQuoteEnquiry({
          env: context.env,
          correlationId,
          data: {
            fullName: defaultName,
            email: defaultEmail,
            companyName: companyName || undefined,
            country: country || 'Not specified',
            serviceRequired: serviceRequired || 'Custom Software',
            projectTitle: subjectOrTitle,
            projectDescription: details,
            currency: currency || 'INR',
            estimatedBudget: budgetRange || 'To be scoped',
            expectedTimeline: expectedTimeline || 'To be discussed',
            additionalRequirements: additionalRequirements || undefined,
            submittedAtIso,
          },
        })
      : await sendContactEnquiry({
          env: context.env,
          correlationId,
          data: {
            fullName: defaultName,
            email: defaultEmail,
            companyName: companyName || undefined,
            subject: subjectOrTitle,
            message: details,
            submittedAtIso,
          },
        });

  if (!savedEnquiry && !emailResult.sent) {
    return errorResponse(
      503,
      'INTEGRATION_NOT_CONFIGURED',
      'Neither database persistence nor Brevo email delivery is configured in this environment.',
      correlationId,
    );
  }

  return jsonResponse(
    {
      ok: true,
      enquiry: savedEnquiry,
      emailDispatched: emailResult.sent,
      message: 'Your enquiry has been recorded cleanly.',
    },
    savedEnquiry ? 201 : 200,
    correlationId,
  );
}
