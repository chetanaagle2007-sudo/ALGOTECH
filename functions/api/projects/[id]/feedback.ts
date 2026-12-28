import {
  cleanMultiLine,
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
  context: {
    request: Request;
    env: PlatformEnv;
    params?: { id?: string };
  } & PlatformTestContext,
): Promise<Response> {
  const correlationId = generateCorrelationId();
  if (context.request.method !== 'POST') {
    return errorResponse(405, 'METHOD_NOT_ALLOWED', 'Only POST requests are accepted.', correlationId, {
      Allow: 'POST',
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
    .select('id, client_id, title')
    .eq('id', projectId)
    .maybeSingle<{ id: string; client_id: string; title: string }>();

  if (!project) {
    return errorResponse(404, 'PROJECT_NOT_FOUND', 'Project not found.', correlationId);
  }
  if (project.client_id !== auth.actor.userId || auth.actor.role !== 'client') {
    return errorResponse(403, 'FORBIDDEN', 'Unauthorized project feedback submission.', correlationId);
  }

  const bodyRes = await parseJsonBody<{ comment?: unknown }>(context.request, 8192);
  if (!bodyRes.ok) {
    return errorResponse(bodyRes.status, bodyRes.code, bodyRes.message, correlationId);
  }

  const comment = cleanMultiLine(bodyRes.data.comment, 3000);
  if (comment.length < 3) {
    return errorResponse(400, 'VALIDATION_ERROR', 'Feedback comment must be at least 3 characters.', correlationId);
  }

  const { data: feedback, error } = await auth.adminClient.rpc('submit_project_feedback', {
    p_project_id: projectId, p_actor_id: auth.actor.userId, p_comment: comment,
  });
  if (error?.code === 'P0429') return errorResponse(429, 'FEEDBACK_LIMIT', 'Please wait before posting more feedback.', correlationId);
  if (error) return errorResponse(500, 'FEEDBACK_SAVE_FAILED', 'Unable to save project feedback.', correlationId);
  if (!feedback) return errorResponse(403, 'FORBIDDEN', 'Unauthorized project feedback submission.', correlationId);

  return jsonResponse({ ok: true, feedback }, 201, correlationId);
}
