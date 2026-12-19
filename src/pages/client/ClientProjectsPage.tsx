import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { Download, FolderKanban, MessageSquarePlus, Search } from 'lucide-react';
import { SeoHead } from '@/components/SeoHead';
import { getInputBorderClass, inputBaseClasses } from '@/components/forms/formStyles';
import { PortalShell } from '@/components/portal/PortalShell';
import { StatusBadge } from '@/components/portal/StatusBadge';
import { Button } from '@/components/ui/Button';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { FilterPills, ProgressBar } from '@/components/ui/WorkspacePrimitives';
import { apiFetch, downloadProjectDocument } from '@/lib/platformApi';
import { cn } from '@/lib/utils';

interface ProjectListRow {
  id: string;
  title: string;
  status: string;
  progressPercent: number;
  service_type: string;
}

interface ProjectDetailPayload {
  project: ProjectListRow & { overview: string; description: string; target_start_date: string | null; target_end_date: string | null };
  milestones: Array<{ id: string; title: string; deliverable: string; status: string; due_date: string | null }>;
  tasks: Array<{ id: string; title: string; status: string }>;
  documents: Array<{ id: string; title: string; category: string; mime_type: string; size_bytes: number }>;
  activity: Array<{ id: string; actor_role: string; summary: string; created_at: string }>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DocumentHistory({ projectId, documentId, download }: {
  projectId: string;
  documentId: string;
  download: (version: number) => void;
}) {
  const [versions, setVersions] = useState<Array<{ version_number: number; created_at: string }>>([]);
  const [status, setStatus] = useState<'closed' | 'loading' | 'ready' | 'error'>('closed');

  async function openHistory() {
    setStatus('loading');
    const result = await apiFetch<{ versions: typeof versions }>(`/api/projects/${projectId}/documents?history=${documentId}`);
    setVersions(result.data?.versions ?? []);
    setStatus(result.ok ? 'ready' : 'error');
  }

  return (
    <div className="mt-2">
      <Button size="sm" variant="secondary" aria-expanded={status !== 'closed'} disabled={status === 'loading'}
        onClick={() => status === 'ready' ? setStatus('closed') : void openHistory()}>
        {status === 'ready' ? 'Hide version history' : status === 'loading' ? 'Loading history…' : 'Version history'}
      </Button>
      {status === 'error' && <p role="alert" className="mt-2 text-sm text-slate-300">Unable to load version history.</p>}
      {status === 'ready' && (versions.length === 0 ? <p className="mt-2 text-sm text-slate-300">No versions available.</p> : (
        <ul className="mt-2 space-y-1">
          {versions.map((version) => <li key={version.version_number} className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => download(version.version_number)}>Download version {version.version_number}</Button>
            <time dateTime={version.created_at} className="text-sm text-slate-300">{new Date(version.created_at).toLocaleDateString()}</time>
          </li>)}
        </ul>
      ))}
    </div>
  );
}

export default function ClientProjectsPage() {
  const [projects, setProjects] = useState<ProjectListRow[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [detail, setDetail] = useState<ProjectDetailPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [feedbackText, setFeedbackText] = useState('');
  const [docSearch, setDocSearch] = useState('');
  const [docCategory, setDocCategory] = useState('all');
  const [notice, setNotice] = useState<string | null>(null);
  const downloadInProgress = useRef(false);

  const loadDetail = useCallback(async (id: string) => {
    if (!id) return;
    const res = await apiFetch<ProjectDetailPayload>(`/api/projects/${id}`);
    if (res.ok && res.data) setDetail(res.data);
  }, []);

  useEffect(() => {
    let active = true;
    void apiFetch<{ projects: ProjectListRow[] }>('/api/projects').then((res) => {
      if (!active) return;
      if (res.ok && res.data) {
        setProjects(res.data.projects);
        if (res.data.projects.length > 0) {
          setSelectedId((prev) => prev || res.data!.projects[0].id);
        }
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedId) return;
    let active = true;
    void apiFetch<ProjectDetailPayload>(`/api/projects/${selectedId}`).then((res) => {
      if (active && res.ok && res.data) setDetail(res.data);
    });
    return () => {
      active = false;
    };
  }, [selectedId]);

  const handleDownloadDoc = async (docId: string, version?: number) => {
    if (!selectedId || downloadInProgress.current) return;
    downloadInProgress.current = true;
    try {
      setNotice(await downloadProjectDocument(selectedId, docId, version));
    } finally {
      downloadInProgress.current = false;
    }
  };

  const handleSendFeedback = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedId || feedbackText.trim().length < 3) return;
    setNotice(null);
    const res = await apiFetch(`/api/projects/${selectedId}/feedback`, {
      method: 'POST',
      body: { comment: feedbackText.trim() },
    });
    if (res.ok) {
      setFeedbackText('');
      setNotice('Feedback recorded in project activity.');
      await loadDetail(selectedId);
    } else {
      setNotice(res.message || 'Unable to post feedback.');
    }
  };

  const docCategories = detail ? ['all', ...Array.from(new Set(detail.documents.map((d) => d.category)))] : [];
  const docQuery = docSearch.trim().toLowerCase();
  const visibleDocs = detail
    ? detail.documents.filter((d) => {
      if (docCategory !== 'all' && d.category !== docCategory) return false;
      return !docQuery || `${d.title} ${d.category} ${d.mime_type}`.toLowerCase().includes(docQuery);
    })
    : [];

  return (
    <>
      <SeoHead title="Projects" description="Track project milestones and deliverables." path="/client/projects" noIndex />
      <PortalShell mode="client" title="Projects & Milestones" subtitle="Genuine milestone-derived progress, deliverables, tasks, and activity log">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <SurfaceCard className="p-4 lg:col-span-4">
            <h2 className="border-b border-line pb-3 font-display text-sm font-semibold uppercase tracking-wider text-ink">
              Projects
            </h2>
            {loading ? (
              <p className="py-8 text-center text-xs text-slate-muted">Loading projects...</p>
            ) : projects.length === 0 ? (
              <div className="py-10 text-center">
                <FolderKanban className="mx-auto h-7 w-7 text-slate-muted" aria-hidden="true" />
                <p className="mt-2 text-xs text-slate-muted">No project workspaces active yet.</p>
              </div>
            ) : (
              <ul className="mt-3 space-y-2">
                {projects.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => { setSelectedId(p.id); setDocCategory('all'); setDocSearch(''); }}
                      className={cn(
                        'flex min-h-[44px] w-full cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-colors',
                        selectedId === p.id
                          ? 'border-emerald/55 bg-emerald/10'
                          : 'border-line bg-obsidian/80 hover:border-line-strong',
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-semibold text-ink">{p.title}</span>
                        <StatusBadge status={p.status} />
                      </div>
                      <span className="mt-1 text-xs text-slate-muted tabular-nums">Progress: {p.progressPercent}%</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          <SurfaceCard variant="accent" className="lg:col-span-8">
            {!detail ? (
              <p className="py-12 text-center text-sm text-slate-muted">Select a project to inspect milestones and deliverables.</p>
            ) : (
              <div className="space-y-6">
                <div className="border-b border-line pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-2xl font-bold text-ink">{detail.project.title}</h2>
                    <StatusBadge status={detail.project.status} />
                  </div>
                  <p className="mt-2 text-sm text-slate-muted">{detail.project.overview || detail.project.description}</p>
                  <div className="mt-4">
                    <div className="mb-1.5 flex justify-between text-xs text-slate-muted">
                      <span>Milestone / Task Progress</span>
                      <span className="font-mono text-emerald-bright tabular-nums">{detail.project.progressPercent}%</span>
                    </div>
                    <ProgressBar value={detail.project.progressPercent} label="Project completion progress" />
                  </div>
                </div>

                {/* Milestones */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-bright">Milestones</h3>
                  {detail.milestones.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-muted">No milestones defined yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-2">
                      {detail.milestones.map((m) => (
                        <li key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-obsidian px-4 py-3 text-xs">
                          <div>
                            <p className="font-semibold text-ink">{m.title}</p>
                            {m.deliverable && <p className="mt-0.5 text-slate-muted">{m.deliverable}</p>}
                          </div>
                          <StatusBadge status={m.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Documents */}
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-bright">Deliverables &amp; Documents</h3>
                  {detail.documents.length === 0 ? (
                    <p className="mt-2 text-xs text-slate-muted">No client documents shared yet.</p>
                  ) : (
                    <div className="mt-3 space-y-3">
                      {detail.documents.length > 1 && (
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                          <FilterPills
                            ariaLabel="Filter project documents by category"
                            value={docCategory}
                            onChange={setDocCategory}
                            options={docCategories.map((cat) => ({
                              value: cat,
                              label: cat === 'all' ? 'All' : cat.charAt(0).toUpperCase() + cat.slice(1),
                              count: cat === 'all' ? detail.documents.length : detail.documents.filter((d) => d.category === cat).length,
                            }))}
                          />
                          <div className="relative w-full sm:max-w-[220px]">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-muted" aria-hidden="true" />
                            <input
                              type="search"
                              value={docSearch}
                              onChange={(e) => setDocSearch(e.target.value)}
                              aria-label="Search documents"
                              placeholder="Search documents…"
                              className={cn(inputBaseClasses, getInputBorderClass(false), 'pl-9 text-xs')}
                            />
                          </div>
                        </div>
                      )}
                      {visibleDocs.length === 0 ? (
                        <p className="rounded-lg border border-line bg-obsidian px-4 py-3 text-xs text-slate-muted">No documents match your filter.</p>
                      ) : (
                        <ul className="space-y-2">
                          {visibleDocs.map((d) => (
                            <li key={d.id} className="flex min-w-0 flex-col items-start gap-3 rounded-lg border border-line bg-obsidian px-4 py-3 sm:flex-row sm:justify-between">
                              <div className="min-w-0">
                                <p className="break-words text-sm font-semibold text-ink">{d.title}</p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-muted">
                                  <span className="capitalize">{d.category}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono">{formatBytes(d.size_bytes)}</span>
                                </p>
                                <DocumentHistory key={`${detail.project.id}:${d.id}`} projectId={detail.project.id} documentId={d.id}
                                  download={(version) => { if (selectedId === detail.project.id) void handleDownloadDoc(d.id, version); }} />
                              </div>
                              <Button size="sm" variant="secondary" onClick={() => void handleDownloadDoc(d.id)}>
                                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                                Download
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                {/* Activity & Feedback */}
                <div className="grid grid-cols-1 gap-6 border-t border-line pt-4 md:grid-cols-2">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">Activity History</h3>
                    <ul className="mt-2 max-h-56 space-y-2 overflow-y-auto text-xs text-slate-muted">
                      {detail.activity.map((a) => (
                        <li key={a.id} className="rounded-lg border border-line bg-obsidian p-2.5">
                          <p className="text-ink">{a.summary}</p>
                          <p className="mt-1 font-mono text-[10px] text-slate-muted">
                            {new Date(a.created_at).toLocaleString()}
                          </p>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <form onSubmit={handleSendFeedback} className="space-y-2.5">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-muted">Post Client Feedback</h3>
                    <textarea
                      rows={3}
                      aria-label="Client feedback"
                      value={feedbackText}
                      onChange={(e) => setFeedbackText(e.target.value)}
                      placeholder="Share review notes or questions for ALGOTECH..."
                      className={cn(inputBaseClasses, getInputBorderClass(false))}
                    />
                    {notice && <p role="status" className="text-xs text-emerald-bright">{notice}</p>}
                    <Button type="submit" size="sm" variant="primary" disabled={feedbackText.trim().length < 3}>
                      <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                      Submit Feedback
                    </Button>
                  </form>
                </div>
              </div>
            )}
          </SurfaceCard>
        </div>
      </PortalShell>
    </>
  );
}
