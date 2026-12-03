import {
  calculateProjectProgress,
  type ProgressMilestoneLike,
  type ProgressTaskLike,
} from '../../../../shared/platform.ts';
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
import {
  listAuthorizedProjectDocuments,
} from '../../../_lib/projectDocuments.ts';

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

  const projectId = context.params?.id;
  if (!isUuid(projectId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid project ID is required.', correlationId);
  }

  const { data: project, error } = await auth.adminClient
    .from('projects')
    .select('*')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string; [key: string]: unknown }>();

  if (error || !project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }

  if (auth.actor.role !== 'admin' && project.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'You do not have access to this project.', correlationId);
  }

  let tasksQuery = auth.adminClient
    .from('project_tasks')
    .select('*')
    .eq('project_id', projectId)
    .order('created_at', { ascending: true });

  if (auth.actor.role !== 'admin') {
    tasksQuery = tasksQuery.eq('client_visible', true);
  }

  const activityQuery = auth.actor.role === 'admin'
    ? auth.adminClient.from('project_activity').select('*')
    : auth.adminClient.from('project_activity')
      .select('id, actor_role, summary, created_at')
      .neq('activity_type', 'document_uploaded');

  const [
    { data: milestones, error: milestoneError },
    { data: tasks, error: taskError },
    { data: activity, error: activityError },
    documentsResult,
    { data: feedback, error: feedbackError },
  ] = await Promise.all([
    auth.adminClient
      .from('project_milestones')
      .select('*')
      .eq('project_id', projectId)
      .order('sort_order', { ascending: true }),
    tasksQuery,
    activityQuery
      .eq('project_id', projectId)
      .order('created_at', { ascending: false })
      .limit(100),
    listAuthorizedProjectDocuments(auth.adminClient, projectId, auth.actor),
    auth.adminClient
      .from('project_feedback')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false }),
  ]);

  if (documentsResult.error || !documentsResult.documents) {
    return errorResponse(500, 'DOCUMENTS_LOAD_FAILED', 'Unable to load project documents.', correlationId);
  }
  if (milestoneError || taskError || activityError || feedbackError) {
    return errorResponse(500, 'PROJECT_DETAIL_LOAD_FAILED', 'Unable to load the complete project work plan.', correlationId);
  }

  const ms = (milestones ?? []) as ProgressMilestoneLike[];
  const ts = (tasks ?? []) as ProgressTaskLike[];

  return jsonResponse(
    {
      ok: true,
      project: {
        ...project,
        progressPercent: calculateProjectProgress(ms, ts),
      },
      milestones: milestones ?? [],
      tasks: tasks ?? [],
      activity: activity ?? [],
      documents: documentsResult.documents,
      feedback: feedback ?? [],
    },
    200,
    correlationId,
  );
}
