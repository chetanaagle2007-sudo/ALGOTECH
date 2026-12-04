import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Upload } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ProjectWorkPlan } from '@/components/portal/ProjectWorkPlan';
import { MAX_PROJECT_DOCUMENT_BYTES, PROJECT_STATUSES, PROJECT_TRANSITIONS, type ProjectStatus } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { WorkspaceTask } from '@/components/portal/WorkspaceTask';
import { apiFetch } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface ProjectRow {
  id: string;
  client_id: string;
  title: string;
  status: ProjectStatus;
  progressPercent: number;
  service_type: string;
}

type VersionTarget = { id: string; title: string; current_version: number; folder_id: string | null; access_mode: string };
type DocumentFolder = { id: string; name: string; parent_folder_id: string | null; client_visible: boolean };
interface DocumentWorkspace {
  documents: VersionTarget[];
  folders: DocumentFolder[];
  grantedDocumentIds: string[];
}

function folderLabel(folder: DocumentFolder, folders: DocumentFolder[]): string {
  const names = [folder.name];
  const visited = new Set([folder.id]);
  let parentId = folder.parent_folder_id;
  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = folders.find((candidate) => candidate.id === parentId);
    if (!parent) break;
    names.unshift(parent.name);
    parentId = parent.parent_folder_id;
  }
  return names.join(' / ');
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string; email: string }>>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const sourceClient = searchParams.get('client') ?? '';
  const sourceProposal = searchParams.get('proposal');
  const [selectedId, setSelectedId] = useState(() => searchParams.get('project') ?? '');
  const [newTitle, setNewTitle] = useState('');
  const [newClientId, setNewClientId] = useState(sourceClient);
  const [newOverview, setNewOverview] = useState('');
  const [updateSummary, setUpdateSummary] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [documentList, setDocumentList] = useState<DocumentWorkspace & { projectId: string; error?: string }>();
  const [uploadTarget, setUploadTarget] = useState('');
  const uploadInProgress = useRef(false);
  const currentDocuments = documentList?.projectId === selectedId ? documentList.documents : [];
  const workspace = documentList?.projectId === selectedId ? documentList : undefined;

  function fetchWorkspace(projectId: string) {
    return apiFetch<DocumentWorkspace>(`/api/projects/${projectId}/documents?workspace=1`).then((response) => ({
      projectId, documents: response.data?.documents ?? [], folders: response.data?.folders ?? [],
      grantedDocumentIds: response.data?.grantedDocumentIds ?? [],
      error: response.ok ? undefined : 'Unable to load the document workspace.',
    }));
  }

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void fetchWorkspace(selectedId).then((result) => { if (active) setDocumentList(result); });
    return () => { active = false; };
  }, [selectedId]);

  const load = useCallback(async () => {
    setLoading(true);
    const [projRes, clientRes] = await Promise.all([
      apiFetch<{ projects: ProjectRow[] }>('/api/projects?limit=50'),
      apiFetch<{ clients: Array<{ id: string; full_name: string; email: string }> }>('/api/admin/clients?limit=100'),
    ]);
    if (projRes.ok && projRes.data) {
      setProjects(projRes.data.projects);
      if (projRes.data.projects.length > 0 && !selectedId) {
        setSelectedId(projRes.data.projects[0].id);
      }
    }
    if (clientRes.ok && clientRes.data) setClients(clientRes.data.clients);
    setLoading(false);
  }, [selectedId]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      apiFetch<{ projects: ProjectRow[] }>('/api/projects?limit=50'),
      apiFetch<{ clients: Array<{ id: string; full_name: string; email: string }> }>('/api/admin/clients?limit=100'),
    ]).then(([projRes, clientRes]) => {
      if (!active) return;
      if (projRes.ok && projRes.data) {
        setProjects(projRes.data.projects);
        if (projRes.data.projects.length > 0) {
          setSelectedId((prev) => prev || projRes.data!.projects[0].id);
        }
      }
      if (clientRes.ok && clientRes.data) setClients(clientRes.data.clients);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const selectedProject = projects.find((p) => p.id === selectedId) || null;
  const allowedNext = selectedProject
    ? [selectedProject.status, ...PROJECT_TRANSITIONS[selectedProject.status]]
    : [...PROJECT_STATUSES];

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await apiFetch('/api/admin/projects', {
      method: 'POST',
      body: { clientId: newClientId, title: newTitle, overview: newOverview, proposalId: newClientId === sourceClient ? sourceProposal : null },
    });
    if (res.ok) {
      setNewTitle('');
      setNewOverview('');
      setNotice('Project workspace created.');
      await load();
    } else {
      setNotice(res.message || 'Unable to create project.');
    }
  };

  const handleStatusChange = async (status: string) => {
    if (!selectedProject) return;
    setNotice(null);
    const res = await apiFetch(`/api/admin/projects/${selectedProject.id}`, {
      method: 'PATCH',
      body: { status },
    });
    if (res.ok) {
      setNotice(`Project transitioned to "${status}".`);
      await load();
    } else {
      setNotice(res.message || 'Invalid transition.');
    }
  };

  const handlePostUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProject || updateSummary.trim().length < 3) return;
    const res = await apiFetch(`/api/admin/projects/${selectedProject.id}`, {
      method: 'PATCH',
      body: { action: 'add_update', summary: updateSummary.trim() },
    });
    if (res.ok) {
      setUpdateSummary('');
      setNotice('Activity update published in the client workspace.');
    } else {
      setNotice(res.message || 'Unable to post the project update.');
    }
  };

  const handleUploadDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !selectedProject || uploadInProgress.current) return;
    if (file.size < 1 || file.size > MAX_PROJECT_DOCUMENT_BYTES) {
      setNotice('Select a non-empty document no larger than 20 MiB.');
      return;
    }
    const target = currentDocuments.find((document) => `${selectedProject.id}/${document.id}` === uploadTarget);
    const mimeType = file.type || 'application/octet-stream';
    uploadInProgress.current = true;
    setNotice(null);

    try {
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()));
      const sha256 = Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
      const urlRes = await apiFetch<{ objectPath: string; signedUploadUrl: string }>(
        `/api/admin/projects/${selectedProject.id}`,
        {
          method: 'PATCH',
          body: {
            action: 'document_upload_url',
            fileName: file.name,
            mimeType,
            sizeBytes: file.size,
          },
        },
      );
      if (!urlRes.ok || !urlRes.data) {
        setNotice(urlRes.message || 'Unable to prepare upload URL.');
        return;
      }

      const putRes = await fetch(urlRes.data.signedUploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': mimeType },
        redirect: 'error',
        body: file,
      });
      if (!putRes.ok) {
        setNotice('File upload to private Storage failed.');
        return;
      }

      const regRes = await apiFetch(`/api/admin/projects/${selectedProject.id}`, {
        method: 'PATCH',
        body: {
          action: 'register_document',
          title: file.name,
          category: 'deliverable',
          objectPath: urlRes.data.objectPath,
          mimeType,
          sizeBytes: file.size,
          sha256,
          ...(target ? { versionOf: target.id, expectedVersion: target.current_version } : {}),
        },
      });
      const success = target ? 'New version registered.' : 'Private deliverable uploaded & shared.';
      setNotice(regRes.ok ? success : regRes.message || 'Registration failed.');
      if (regRes.ok || regRes.status === 409) await reloadWorkspace(selectedProject.id);
    } catch {
      setNotice('Could not confirm the upload. Review Storage before retrying.');
    } finally {
      uploadInProgress.current = false;
    }
  };

  async function reloadWorkspace(projectId: string) {
    const result = await fetchWorkspace(projectId);
    setDocumentList((current) => current && current.projectId !== projectId ? current : result);
  }

  async function saveWorkspace(projectId: string, body: Record<string, unknown>) {
    const response = await apiFetch(`/api/admin/projects/${projectId}`, { method: 'PATCH', body });
    setNotice(response.ok ? 'Document workspace saved.' : response.message || 'Unable to save workspace.');
    if (response.ok) await reloadWorkspace(projectId);
    return response.ok;
  }

  return (
    <>
      <SeoHead title="Admin Projects" description="Manage client projects and 15 lifecycle states." path="/admin/projects" noIndex />
      <PortalShell mode="admin" title="Projects & Delivery" subtitle="Manage all 15 project statuses, milestones, updates, and deliverables">
        {notice && (
          <SurfaceCard role="status" className="mb-6 border-line p-3.5 text-sm text-ink">
            {notice}
          </SurfaceCard>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="lg:col-span-4">
            <WorkspaceTask title="New project" open={Boolean(sourceClient)}>
            <form onSubmit={handleCreateProject} className="mt-4 space-y-3">
              <FormField id="proj-client" label="Client" required>
                <select
                  id="proj-client"
                  required
                  value={newClientId}
                  onChange={(e) => setNewClientId(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                >
                  <option value="">Select client...</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>{c.full_name || c.email}</option>
                  ))}
                </select>
              </FormField>
              <FormField id="proj-title" label="Project Title" required>
                <input
                  id="proj-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <FormField id="proj-ov" label="Overview">
                <textarea
                  id="proj-ov"
                  rows={2}
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  className={cn(inputBaseClasses, getInputBorderClass(false))}
                />
              </FormField>
              <Button type="submit" size="md" variant="primary" className="w-full">
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create Project
              </Button>
            </form>
            </WorkspaceTask>

            <h3 className="mt-6 border-t border-[#1E293B] pt-4 text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Active Workspaces
            </h3>
            {loading ? (
              <p className="py-4 text-xs text-[#94A3B8]">Loading...</p>
            ) : (
              <ul className="mt-2 space-y-2">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => { setSelectedId(p.id); setSearchParams({ project: p.id }); }}
                      className={cn(
                        'flex min-h-[44px] w-full cursor-pointer items-center justify-between gap-2 rounded-xl border p-3 text-left text-xs',
                        selectedId === p.id
                          ? 'border-[#10B981]/50 bg-[#10B981]/10'
                          : 'border-[#1E293B] bg-[#090B10]',
                      )}
                    >
                      <span className="truncate font-semibold text-[#F8FAFC]">{p.title}</span>
                      <StatusBadge status={p.status} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard className="lg:col-span-8">
            {!selectedProject ? (
              <p className="py-12 text-center text-sm text-[#94A3B8]">Select a project to manage status, milestones, and deliverables.</p>
            ) : (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E293B] pb-4">
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#F8FAFC]">{selectedProject.title}</h2>
                    <p className="mt-1 text-xs text-[#94A3B8]">Computed Progress: {selectedProject.progressPercent}%</p>
                  </div>
                  <select
                    aria-label="Project status transition"
                    value={selectedProject.status}
                    onChange={(e) => void handleStatusChange(e.target.value)}
                    className="min-h-[44px] rounded-xl border border-[#1E293B] bg-[#090B10] px-3 py-2 text-xs font-medium text-[#34D399]"
                  >
                    {allowedNext.map((s) => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                  <Link className="inline-flex min-h-11 items-center text-sm text-emerald-bright underline underline-offset-4"
                    to={`/admin/invoices?client=${selectedProject.client_id}&project=${selectedProject.id}`}>Issue project invoice</Link>
                </div>

                <ProjectWorkPlan key={selectedProject.id} projectId={selectedProject.id} onSaved={() => void load()} />
                {workspace && !workspace.error && (
                  <section className="space-y-3 rounded-xl border border-[#1E293B] bg-[#090B10] p-4" aria-label="Document workspace">
                    <h3 className="text-sm font-semibold text-[#F8FAFC]">Document folders and access</h3>
                    <form className="flex flex-wrap items-end gap-2" onSubmit={async (event) => {
                      event.preventDefault();
                      const form = event.currentTarget;
                      const fields = new FormData(form);
                      if (await saveWorkspace(selectedId, { action: 'create_document_folder', name: fields.get('name'),
                        folderId: fields.get('parent') || null, clientVisible: fields.has('visible') })) form.reset();
                    }}>
                      <label className="text-xs text-slate-300">Folder name
                        <input name="name" required maxLength={80} className={cn(inputBaseClasses, 'block')} />
                      </label>
                      <label className="text-xs text-slate-300">Parent folder
                        <select name="parent" className={cn(inputBaseClasses, 'block')}>
                          <option value="">Project root</option>
                          {workspace.folders.map((folder) => <option key={folder.id} value={folder.id}>{folderLabel(folder, workspace.folders)}</option>)}
                        </select>
                      </label>
                      <label className="flex min-h-[44px] items-center gap-2 text-xs text-slate-300">
                        <input name="visible" type="checkbox" /> Visible to client
                      </label>
                      <Button size="sm" variant="secondary" type="submit">Create folder</Button>
                    </form>
                    {workspace.documents.map((document) => (
                      <details key={document.id} className="border-t border-[#1E293B] pt-2 text-sm">
                        <summary className="cursor-pointer break-words">{document.title}</summary>
                        <form key={`${document.folder_id}:${document.access_mode}:${workspace.grantedDocumentIds.includes(document.id)}`}
                          className="mt-2 flex flex-wrap items-end gap-2" onSubmit={(event) => {
                            event.preventDefault();
                            const fields = new FormData(event.currentTarget);
                            const accessMode = fields.get('access');
                            void saveWorkspace(selectedId, { action: 'set_document_access', documentId: document.id,
                              folderId: fields.get('folder') || null, accessMode,
                              grantClient: accessMode === 'restricted' && fields.has('grant') });
                          }}>
                          <label className="text-xs text-slate-300">Folder
                            <select name="folder" defaultValue={document.folder_id ?? ''} className={cn(inputBaseClasses, 'block')}>
                              <option value="">Project root</option>
                              {workspace.folders.map((folder) => <option key={folder.id} value={folder.id}>{folderLabel(folder, workspace.folders)}</option>)}
                            </select>
                          </label>
                          <label className="text-xs text-slate-300">Access
                            <select name="access" defaultValue={document.access_mode} className={cn(inputBaseClasses, 'block')}>
                              <option value="client">Assigned client</option>
                              <option value="admin_only">Administrator only</option>
                              <option value="restricted">Restricted</option>
                            </select>
                          </label>
                          <label className="flex min-h-[44px] items-center gap-2 text-xs text-slate-300">
                            <input name="grant" type="checkbox" defaultChecked={workspace.grantedDocumentIds.includes(document.id)} /> Grant restricted access to assigned client
                          </label>
                          <Button size="sm" variant="secondary" type="submit">Save settings</Button>
                        </form>
                      </details>
                    ))}
                  </section>
                )}

                <form onSubmit={handlePostUpdate} className="space-y-3 rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Post Engineering Update</h3>
                  <textarea
                    rows={2}
                    value={updateSummary}
                    onChange={(e) => setUpdateSummary(e.target.value)}
                    placeholder="Record progress note in immutable project activity..."
                    className={cn(inputBaseClasses, getInputBorderClass(false))}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="text-xs text-slate-300">
                      Document upload destination
                      <select value={uploadTarget.startsWith(`${selectedId}/`) ? uploadTarget : ''}
                        onChange={(event) => setUploadTarget(event.target.value)}
                        className={cn(inputBaseClasses, 'mt-1 block', getInputBorderClass(false))}>
                        <option value="">New document</option>
                        {currentDocuments.map((document) => <option key={document.id} value={`${selectedId}/${document.id}`}>
                          {document.title} (currently version {document.current_version})
                        </option>)}
                      </select>
                    </label>
                    {documentList?.projectId === selectedId && documentList.error && <p role="alert">{documentList.error}</p>}
                    <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[#1E293B] bg-[#101827] px-3.5 py-2 text-xs font-medium text-[#F8FAFC] hover:border-[#10B981]/50">
                      <Upload className="h-4 w-4 text-[#34D399]" aria-hidden="true" />
                      Upload Private Deliverable
                      <input type="file" className="sr-only" onChange={handleUploadDoc} />
                    </label>
                    <Button type="submit" size="sm" variant="primary">Post Activity Update</Button>
                  </div>
                </form>
              </div>
            )}
          </SurfaceCard>
        </div>
      </PortalShell>
    </>
  );
}
