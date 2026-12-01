import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Plus, Upload } from 'lucide-react';
import { PROJECT_STATUSES, PROJECT_TRANSITIONS, type ProjectStatus } from '../../../shared/platform';
import { SeoHead } from '@/components/SeoHead';
import { FormField } from '@/components/forms/FormField';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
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

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<ProjectRow[]>([]);
  const [clients, setClients] = useState<Array<{ id: string; full_name: string; email: string }>>([]);
  const [selectedId, setSelectedId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newClientId, setNewClientId] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [milestoneTitle, setMilestoneTitle] = useState('');
  const [milestoneStatus, setMilestoneStatus] = useState<'pending' | 'in_progress' | 'in_review' | 'completed'>('pending');
  const [updateSummary, setUpdateSummary] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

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
      body: { clientId: newClientId, title: newTitle, overview: newOverview },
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

  const handleAddMilestone = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedProject || !milestoneTitle.trim()) return;
    const res = await apiFetch(`/api/admin/projects/${selectedProject.id}`, {
      method: 'PATCH',
      body: { action: 'upsert_milestone', title: milestoneTitle.trim(), status: milestoneStatus },
    });
    if (res.ok) {
      setMilestoneTitle('');
      setNotice('Milestone saved and progress recalculated.');
      await load();
    } else {
      setNotice(res.message || 'Unable to save milestone.');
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
      setNotice('Activity update posted to client.');
    }
  };

  const handleUploadDoc = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedProject) return;
    setNotice(null);

    const urlRes = await apiFetch<{ objectPath: string; signedUploadUrl: string }>(
      `/api/admin/projects/${selectedProject.id}`,
      {
        method: 'PATCH',
        body: {
          action: 'document_upload_url',
          fileName: file.name,
          mimeType: file.type || 'application/pdf',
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
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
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
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: file.size,
      },
    });
    setNotice(regRes.ok ? 'Private deliverable uploaded & shared.' : regRes.message || 'Registration failed.');
  };

  return (
    <>
      <SeoHead title="Admin Projects" description="Manage client projects and 15 lifecycle states." path="/admin/projects" noIndex />
      <PortalShell mode="admin" title="Projects & Delivery" subtitle="Manage all 15 project statuses, milestones, updates, and deliverables">
        {notice && (
          <SurfaceCard className="mb-6 border-[#10B981]/40 bg-[#10B981]/10 p-3.5 text-xs text-[#34D399]">
            {notice}
          </SurfaceCard>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="lg:col-span-4">
            <h2 className="font-display text-base font-semibold text-[#F8FAFC]">New Project</h2>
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
                      onClick={() => setSelectedId(p.id)}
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
                </div>

                <form onSubmit={handleAddMilestone} className="space-y-3 rounded-xl border border-[#1E293B] bg-[#090B10] p-4">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#34D399]">Add / Record Milestone</h3>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={milestoneTitle}
                      onChange={(e) => setMilestoneTitle(e.target.value)}
                      placeholder="Milestone title"
                      className={cn(inputBaseClasses, 'sm:col-span-2', getInputBorderClass(false))}
                    />
                    <select
                      value={milestoneStatus}
                      onChange={(e) => setMilestoneStatus(e.target.value as typeof milestoneStatus)}
                      className={cn(inputBaseClasses, getInputBorderClass(false))}
                    >
                      <option value="pending">Pending</option>
                      <option value="in_progress">In Progress</option>
                      <option value="in_review">In Review</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                  <Button type="submit" size="sm" variant="secondary">Save Milestone</Button>
                </form>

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
