import { isValidProjectStatus, type ProjectStatus } from '../../../../shared/platform.ts';
import { validateClientReference } from '../../../_lib/clientReferences.ts';
import { sendProjectUpdateNotification } from '../../emailNotifications.ts';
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
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../../_lib/supabase.ts';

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

  const bodyRes = await parseJsonBody<Record<string, unknown>>(context.request, 32768);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const body = bodyRes.data;
  const clientId = body.clientId;
  if (!isUuid(clientId)) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Valid clientId is required.', correlationId);
  }

  const title = cleanSingleLine(body.title, 180);
  if (title.length < 3) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Project title must be at least 3 characters.', correlationId);
  }

  const requestedStatus = cleanSingleLine(body.status, 60) || 'Enquiry Received';
  const status: ProjectStatus = isValidProjectStatus(requestedStatus) ? requestedStatus : 'Enquiry Received';
  const overview = cleanMultiLine(body.overview, 3000);
  const description = cleanMultiLine(body.description, 6000);
  const serviceType = cleanSingleLine(body.serviceType, 100) || 'Custom Software';
  const proposalRef = await validateClientReference(auth.adminClient, 'proposals', body.proposalId, clientId);
  if (!proposalRef.ok) {
    return errorResponse(proposalRef.status, proposalRef.code, proposalRef.message, correlationId);
  }
  const proposalId = proposalRef.id;
  const enquiryRef = await validateClientReference(auth.adminClient, 'enquiries', body.enquiryId, clientId);
  if (!enquiryRef.ok) {
    return errorResponse(enquiryRef.status, enquiryRef.code, enquiryRef.message, correlationId);
  }
  const enquiryId = enquiryRef.id;
  const targetStartDate =
    typeof body.targetStartDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetStartDate)
      ? body.targetStartDate
      : null;
  const targetEndDate =
    typeof body.targetEndDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetEndDate)
      ? body.targetEndDate
      : null;

  const { data: project, error } = await auth.adminClient.rpc('create_portal_project', {
    p_actor_id: auth.actor.userId,
    p_project: {
      client_id: clientId,
      enquiry_id: enquiryId,
      proposal_id: proposalId,
      title,
      overview,
      description,
      service_type: serviceType,
      status,
      target_start_date: targetStartDate,
      target_end_date: targetEndDate,
    },
  });

  if (error || !project) {
    return errorResponse(500, 'PROJECT_CREATE_FAILED', 'Unable to create project.', correlationId);
  }

  const { data: client } = await auth.adminClient
    .from('profiles')
    .select('email, full_name')
    .eq('id', clientId)
    .maybeSingle<{ email: string; full_name: string }>();

  if (client?.email) {
    const portalBase = context.env.PUBLIC_PORTAL_URL || 'https://algotech-website.pages.dev';
    await sendProjectUpdateNotification({
      env: context.env,
      recipientEmail: client.email,
      recipientName: client.full_name || 'Client',
      projectTitle: title,
      statusLabel: status,
      updateSummary: overview || `Your ALGOTECH project workspace is now active (${status}).`,
      portalUrl: `${portalBase}/client/projects`,
      correlationId,
    });
  }

  return jsonResponse({ ok: true, project }, 201, correlationId);
}
