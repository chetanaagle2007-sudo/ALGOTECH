import type { SupabaseClient } from '@supabase/supabase-js';
import type { AuthenticatedActor } from './supabase.ts';

export interface SafeProjectDocument {
  id: string;
  project_id: string;
  title: string;
  category: string;
  mime_type: string;
  size_bytes: number;
  description: string;
  labels: string[];
  folder_id: string | null;
  access_mode: 'client' | 'admin_only' | 'restricted';
  current_version: number;
  created_at: string;
}

export async function listAuthorizedProjectDocuments(
  adminClient: SupabaseClient,
  projectId: string,
  actor: AuthenticatedActor,
): Promise<{ documents: SafeProjectDocument[] | null; error: unknown }> {
  const { data, error } = await adminClient.rpc('list_authorized_project_documents', {
    p_project_id: projectId,
    p_actor_id: actor.userId,
  });

  return { documents: !error && Array.isArray(data) ? data : null, error };
}

export async function getAuthorizedProjectDocumentForDownload(
  adminClient: SupabaseClient,
  projectId: string,
  documentId: string,
  actor: AuthenticatedActor,
  version?: number,
): Promise<{ document: { object_path: string; mime_type: string; current_version: number; size_bytes?: number } | null; error: unknown }> {
  const { data, error } = await adminClient.rpc(version === undefined
    ? 'authorized_project_document_delivery' : 'authorized_document_version_delivery', {
    p_project_id: projectId,
    p_document_id: documentId,
    p_actor_id: actor.userId,
    ...(version === undefined ? {} : { p_version: version }),
  });

  return {
    document: !error && typeof data?.object_path === 'string'
      && typeof data.mime_type === 'string' && Number.isSafeInteger(data.current_version)
      && (version === undefined || (data.current_version === version && Number.isSafeInteger(data.size_bytes)
        && data.size_bytes > 0))
      ? data
      : null,
    error,
  };
}
