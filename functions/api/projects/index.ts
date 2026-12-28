import {
  calculateProjectProgress,
  type ProgressMilestoneLike,
  type ProgressTaskLike,
} from '../../../shared/platform.ts';
import {
  errorResponse,
  generateCorrelationId,
  getPaginationParams,
  jsonResponse,
} from '../../_lib/http.ts';
import {
  requireAuth,
  type PlatformEnv,
  type PlatformTestContext,
} from '../../_lib/supabase.ts';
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
  if (context.request.method !== 'GET') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only GET requests are accepted.', correlationId, {
      Allow: 'GET',
    });
  }

  const auth = await requireAuth(context, correlationId);
  if (!auth.ok) return auth.response;

  const { limit, offset } = getPaginationParams(context.request.url);

  let query = auth.adminClient
    .from('projects')
    .select(
      'id, client_id, enquiry_id, proposal_id, assigned_admin_id, title, overview, service_type, status, target_start_date, target_end_date, completed_at, delivered_at, created_at, updated_at',
      { count: 'exact' },
    )
    .order('updated_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (auth.actor.role !== 'admin') {
    query = query.eq('client_id', auth.actor.userId);
  }

  const { data: projects, error, count } = await query;
  if (error) {
    return errorResponse(500, 'PROJECTS_LOAD_FAILED', 'Unable to load projects.', correlationId);
  }

  const projectIds = (projects ?? []).map((p: { id: string }) => p.id);
  const milestoneMap = new Map<string, ProgressMilestoneLike[]>();
  const taskMap = new Map<string, ProgressTaskLike[]>();

  if (projectIds.length > 0) {
    const [{ data: milestones, error: milestoneError }, { data: tasks, error: taskError }] = await Promise.all([
      auth.adminClient
        .from('project_milestones')
        .select('project_id, status')
        .in('project_id', projectIds),
      auth.adminClient
        .from('project_tasks')
        .select('project_id, status, client_visible')
        .in('project_id', projectIds),
    ]);
    if (milestoneError || taskError) {
      return errorResponse(500, 'PROJECTS_LOAD_FAILED', 'Unable to verify project progress.', correlationId);
    }

    for (const m of milestones ?? []) {
      const pid = String((m as { project_id: string }).project_id);
      const list = milestoneMap.get(pid) ?? [];
      list.push({ status: (m as { status: ProgressMilestoneLike['status'] }).status });
      milestoneMap.set(pid, list);
    }
    for (const t of tasks ?? []) {
      const row = t as { project_id: string; status: ProgressTaskLike['status']; client_visible: boolean };
      if (auth.actor.role !== 'admin' && !row.client_visible) continue;
      const list = taskMap.get(row.project_id) ?? [];
      list.push({ status: row.status });
      taskMap.set(row.project_id, list);
    }
  }

  const enriched = (projects ?? []).map((proj) => {
    const pid = String((proj as { id: string }).id);
    const ms = milestoneMap.get(pid) ?? [];
    const ts = taskMap.get(pid) ?? [];
    return {
      ...(proj as Record<string, unknown>),
      progressPercent: calculateProjectProgress(ms, ts),
      milestoneCount: ms.length,
    };
  });

  const includeArchived = shouldIncludeArchivedTest(context.request.url, auth.actor.role);
  const segregated = !includeArchived && auth.actor.role === 'admin'
    ? await loadSegregatedTestSets(auth.adminClient)
    : null;

  const visibleProjects = segregated
    ? enriched.filter((proj) => {
        const row = proj as { id?: unknown; client_id?: unknown };
        return !isSegregatedRecord('project', row.id, segregated) && !isSegregatedUser(row.client_id, null, segregated);
      })
    : enriched;

  return jsonResponse(
    { ok: true, projects: visibleProjects, total: segregated ? visibleProjects.length : (count ?? 0) },
    200,
    correlationId,
  );
}
