BEGIN;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '60s';

CREATE FUNCTION public.authorized_document_version_delivery(
  p_project_id uuid, p_document_id uuid, p_actor_id uuid, p_version integer
) RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog AS $$
  SELECT jsonb_build_object('object_path', v.object_path, 'mime_type', v.mime_type,
    'current_version', v.version_number, 'size_bytes', v.size_bytes)
  FROM public.project_document_versions v
  WHERE v.project_id = p_project_id AND v.document_id = p_document_id AND v.version_number = p_version
    AND public.authorized_project_document_delivery(p_project_id, p_document_id, p_actor_id) IS NOT NULL;
$$;

CREATE FUNCTION public.list_authorized_document_versions(p_project_id uuid, p_document_id uuid, p_actor_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog AS $$
  SELECT CASE WHEN public.authorized_project_document_delivery(p_project_id, p_document_id, p_actor_id) IS NOT NULL
    THEN (SELECT coalesce(jsonb_agg(to_jsonb(v) ORDER BY v.version_number DESC), '[]'::jsonb)
      FROM (
        SELECT version_number, size_bytes, mime_type, created_at
        FROM public.project_document_versions WHERE project_id = p_project_id AND document_id = p_document_id
        ORDER BY version_number DESC LIMIT 50
      ) v)
  END;
$$;

REVOKE ALL ON FUNCTION public.authorized_document_version_delivery(uuid,uuid,uuid,integer),
  public.list_authorized_document_versions(uuid,uuid,uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.authorized_document_version_delivery(uuid,uuid,uuid,integer),
  public.list_authorized_document_versions(uuid,uuid,uuid) TO service_role;
COMMIT;
