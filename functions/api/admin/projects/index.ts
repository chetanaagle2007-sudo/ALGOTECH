import { isValidProjectStatus, type ProjectStatus } from '../../../../shared/platform.ts';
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
  createNotificationRecord,
  recordAdminAuditLog,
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
  const proposalId = isUuid(body.proposalId) ? body.proposalId : null;
  const enquiryId = isUuid(body.enquiryId) ? body.enquiryId : null;
  const targetStartDate =
    typeof body.targetStartDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetStartDate)
      ? body.targetStartDate
      : null;
  const targetEndDate =
    typeof body.targetEndDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.targetEndDate)
      ? body.targetEndDate
      : null;

  const { data: project, error } = await auth.adminClient
    .from('projects')
    .insert({
      client_id: clientId,
      enquiry_id: enquiryId,
      proposal_id: proposalId,
      assigned_admin_id: auth.actor.userId,
      title,
      overview,
      description,
      service_type: serviceType,
      status,
      target_start_date: targetStartDate,
      target_end_date: targetEndDate,
    })
    .select('*')
    .single();

  if (error || !project) {
    return errorResponse(500, 'PROJECT_CREATE_FAILED', 'Unable to create project.', correlationId);
  }

  const projectId = String((project as { id: string }).id);

  // Clone milestones if linked to an existing proposal
  if (proposalId) {
    const { data: prop } = await auth.adminClient
      .from('proposals')
      .select('current_version')
      .eq('id', proposalId)
      .maybeSingle<{ current_version: number }>();

    if (prop) {
      const { data: propMilestones } = await auth.adminClient
        .from('proposal_milestones')
        .select('sort_order, title, description, deliverable')
        .eq('proposal_id', proposalId)
        .eq('version', prop.current_version)
        .order('sort_order', { ascending: true });

      if (propMilestones && propMilestones.length > 0) {
        await auth.adminClient.from('project_milestones').insert(
          propMilestones.map((m) => ({
            project_id: projectId,
            sort_order: Number(m.sort_order),
            title: String(m.title),
            description: String(m.description || ''),
            deliverable: String(m.deliverable || ''),
            status: 'pending',
          })),
        );
      }
    }
  }

  await auth.adminClient.from('project_activity').insert({
    project_id: projectId,
    actor_id: auth.actor.userId,
    actor_role: 'admin',
    activity_type: 'project_created',
    summary: `Project initialized in status "${status}".`,
  });

  await recordAdminAuditLog(auth.adminClient, {
    actorUserId: auth.actor.userId,
    action: 'project_created',
    targetType: 'project',
    targetId: projectId,
    metadata: { status, proposalId, enquiryId },
  });

  await createNotificationRecord(auth.adminClient, {
    userId: clientId,
    type: 'project_created',
    title: `Project Workspace Created: ${title}`,
    body: `Current status: ${status}. Track milestones and deliverables in your portal.`,
    linkPath: '/client/projects',
    entityType: 'project',
    entityId: projectId,
  });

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
