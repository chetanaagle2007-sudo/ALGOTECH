import { calculateProjectProgress, type ProgressMilestoneLike } from '../../../../shared/platform.ts';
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

  const projectId = context.params?.id;
  if (!isUuid(projectId)) {
    return errorResponse(400, 'INVALID_ID', 'Valid project ID is required.', correlationId);
  }

  const { data: project } = await auth.adminClient
    .from('projects')
    .select('id, client_id')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string }>();

  if (!project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }
  if (auth.actor.role !== 'admin' && project.client_id !== auth.actor.userId) {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized project milestone access.', correlationId);
  }

  const { data: milestones, error } = await auth.adminClient
    .from('project_milestones')
    .select('*')
    .eq('project_id', projectId)
    .order('sort_order', { ascending: true });

  if (error) {
    return errorResponse(500, 'MILESTONES_LOAD_FAILED', 'Unable to load milestones.', correlationId);
  }

  const progressPercent = calculateProjectProgress((milestones ?? []) as ProgressMilestoneLike[]);
  return jsonResponse({ ok: true, milestones: milestones ?? [], progressPercent }, 200, correlationId);
}
