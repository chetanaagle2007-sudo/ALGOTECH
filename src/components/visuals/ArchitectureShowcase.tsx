import { useState } from 'react';
import {
  ArrowRight,
  Bot,
  Cloud,
  Cpu,
  Globe,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';

type DomainKey = 'web' | 'ai' | 'desktop' | 'cloud';

interface DomainSpec {
  id: DomainKey;
  label: string;
  eyebrow: string;
  summary: string;
  serviceParam: string;
  icon: typeof Globe;
  layers: Array<{
    code: string;
    name: string;
    tech: string;
    metric: string;
  }>;
  guarantees: string[];
  stack: string[];
}

const DOMAINS: DomainSpec[] = [
  {
    id: 'web',
    label: 'Web, Mobile & SaaS',
    eyebrow: 'Full-stack product engineering',
    summary: 'Customer portals, dashboards, corporate websites, and cross-platform apps built on strict TypeScript contracts and role-isolated data.',
    serviceParam: 'Web Application',
    icon: Globe,
    layers: [
      { code: 'L1', name: 'Edge & Routing', tech: 'Cloudflare Pages / HSTS', metric: 'Global CDN' },
      { code: 'L2', name: 'Typed Client UI', tech: 'React 19 / Mobile Apps', metric: 'WCAG-ready' },
      { code: 'L3', name: 'Auth & API Core', tech: 'JWT / Server Role Gate', metric: 'Zero-trust' },
      { code: 'L4', name: 'Isolated Storage', tech: 'PostgreSQL / RLS Vault', metric: 'Per-tenant' },
    ],
    guarantees: ['Strict TypeScript & Zod validation', 'Responsive 320px–1920px layouts', 'Auditable proposal & invoice PDFs'],
    stack: ['React', 'TypeScript', 'React Native', 'PostgreSQL', 'Cloudflare'],
  },
  {
    id: 'ai',
    label: 'AI & Automation',
    eyebrow: 'Human-reviewed intelligent workflows',
    summary: 'Practical AI-assisted extraction, classification, and cross-tool API automation where consequential actions stay behind named human approval.',
    serviceParam: 'AI & Automation',
    icon: Bot,
    layers: [
      { code: 'L1', name: 'Intake & Triggers', tech: 'Forms / Signed Webhooks', metric: 'Rate-limited' },
      { code: 'L2', name: 'Extraction Engine', tech: 'Model APIs / Parsers', metric: 'Budget-capped' },
      { code: 'L3', name: 'Review Gate', tech: 'Human Approval Queue', metric: 'Immutable log' },
      { code: 'L4', name: 'Deterministic Sync', tech: 'CRM / DB / Email Outbox', metric: 'Idempotent' },
    ],
    guarantees: ['Server-side API key protection', 'Exception & retry visibility', 'Explicit human approval gates'],
    stack: ['Python', 'Node.js', 'REST Webhooks', 'Structured JSON', 'Outbox Queues'],
  },
  {
    id: 'desktop',
    label: 'Desktop & Security',
    eyebrow: 'Bespoke systems & analysis tooling',
    summary: 'Internal business software, deterministic file analyzers, CLI utilities, and security-conscious engineering tailored to real workflows.',
    serviceParam: 'Custom Software',
    icon: Terminal,
    layers: [
      { code: 'L1', name: 'Input Isolation', tech: 'Strict Size & MIME Caps', metric: 'Fail-closed' },
      { code: 'L2', name: 'Static Analysis', tech: 'Deterministic Parsers', metric: 'No unsafe eval' },
      { code: 'L3', name: 'Rule Evaluation', tech: 'Policy & Schema Engine', metric: 'Traceable' },
      { code: 'L4', name: 'Structured Report', tech: 'PDF / JSON / Audit CSV', metric: 'Export-safe' },
    ],
    guarantees: ['Least-privilege execution model', 'Formula-safe CSV & sanitized HTML', 'Reproducible Docker packaging'],
    stack: ['TypeScript', 'Python', 'Docker', 'Static Analysis', 'Linux CLI'],
  },
  {
    id: 'cloud',
    label: 'Cloud, Data & APIs',
    eyebrow: 'Resilient backend & analytics foundations',
    summary: 'Normalized databases, analytics dashboards, webhook pipelines, CI/CD release gates, and verified backup/recovery architectures.',
    serviceParam: 'Cloud Solutions',
    icon: Cloud,
    layers: [
      { code: 'L1', name: 'API Gateway', tech: 'HMAC / Bearer Validation', metric: 'Strict CORS' },
      { code: 'L2', name: 'Atomic RPC Layer', tech: 'PL/pgSQL Transactions', metric: 'Replay-safe' },
      { code: 'L3', name: 'Relational Core', tech: 'Forced RLS & Indexes', metric: 'Minor-unit' },
      { code: 'L4', name: 'Backup & DR', tech: 'Encrypted Dumps / CI', metric: 'SHA-256' },
    ],
    guarantees: ['Environment-isolated Preview/Prod', 'Replay-safe financial reconciliation', 'Verified restore & rollback anchors'],
    stack: ['PostgreSQL', 'Supabase', 'Cloudflare Workers', 'GitHub Actions', 'OpenAPI'],
  },
];

export function ArchitectureShowcase() {
  const [selectedId, setSelectedId] = useState<DomainKey>('web');
  const [activeLayerIndex, setActiveLayerIndex] = useState<number>(0);
  const active = DOMAINS.find((d) => d.id === selectedId) ?? DOMAINS[0];
  const ActiveIcon = active.icon;
  const activeLayer = active.layers[activeLayerIndex] ?? active.layers[0];

  return (
    <div className="studio-surface-elevated overflow-hidden rounded-3xl">
      {/* Top interactive domain bar */}
      <div className="flex flex-col gap-3 border-b border-line bg-canvas/90 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="size-2 shrink-0 rounded-full bg-emerald-bright" aria-hidden="true" />
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink">
            System Architecture Topology
          </span>
        </div>

        <div role="tablist" aria-label="Engineering capability domains" className="flex flex-wrap gap-1.5">
          {DOMAINS.map((domain) => {
            const Icon = domain.icon;
            const selected = domain.id === selectedId;
            return (
              <button
                key={domain.id}
                type="button"
                role="tab"
                id={`arch-tab-${domain.id}`}
                aria-selected={selected}
                aria-controls={`arch-panel-${domain.id}`}
                onClick={() => {
                  setSelectedId(domain.id);
                  setActiveLayerIndex(0);
                }}
                className={cn(
                  'inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all',
                  selected
                    ? 'border-emerald/70 bg-emerald/15 text-emerald-bright'
                    : 'border-line bg-panel text-slate-muted hover:border-line-strong hover:text-ink',
                )}
              >
                <Icon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="whitespace-nowrap">{domain.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 3D-Depth Architecture Stack + Engineering Readout */}
      <div
        role="tabpanel"
        id={`arch-panel-${active.id}`}
        aria-labelledby={`arch-tab-${active.id}`}
        className="topo-canvas grid grid-cols-1 gap-6 p-5 sm:p-7 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,0.85fr)] lg:items-center lg:gap-8"
      >
        {/* Left: Interactive 3D-perspective isometric architectural stack */}
        <div className="min-w-0">
          <div className="mb-4 flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-emerald-bright">
              <ActiveIcon className="size-3.5" aria-hidden="true" />
              {active.eyebrow}
            </span>
            <span className="hidden rounded-full border border-line bg-panel px-2.5 py-0.5 font-mono text-[10px] text-slate-muted sm:inline-flex">
              Interactive 4-Layer Stack
            </span>
          </div>

          <div
            className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            style={{ perspective: '1100px' }}
          >
            {active.layers.map((layer, index) => {
              const isFocused = index === activeLayerIndex;
              return (
                <button
                  key={layer.code}
                  type="button"
                  onClick={() => setActiveLayerIndex(index)}
                  onMouseEnter={() => setActiveLayerIndex(index)}
                  onFocus={() => setActiveLayerIndex(index)}
                  aria-pressed={isFocused}
                  className={cn(
                    'group relative cursor-pointer rounded-2xl border p-4 text-left transition-all duration-300 motion-reduce:transform-none motion-reduce:transition-none',
                    isFocused
                      ? 'border-emerald/75 bg-panel shadow-[0_18px_38px_-18px_rgba(16,185,129,0.35)]'
                      : 'border-line bg-panel/90 hover:border-emerald/50',
                  )}
                  style={{
                    transform: isFocused
                      ? 'rotateX(2deg) rotateY(-2deg) translateY(-3px) translateZ(14px)'
                      : 'rotateX(1deg) rotateY(-1deg) translateZ(0px)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-2">
                      <span
                        className={cn(
                          'inline-flex size-7 items-center justify-center rounded-lg border font-mono text-[11px] font-semibold transition-colors',
                          isFocused
                            ? 'border-emerald bg-emerald/20 text-emerald-bright'
                            : 'border-emerald/40 bg-emerald/10 text-emerald-bright',
                        )}
                      >
                        {layer.code}
                      </span>
                      <span className="font-display text-sm font-semibold text-ink">{layer.name}</span>
                    </span>
                    <span className="font-mono text-[10px] text-emerald-bright">{layer.metric}</span>
                  </div>
                  <p className="mt-2.5 font-mono text-xs text-slate-muted">{layer.tech}</p>
                  <span
                    aria-hidden="true"
                    className={cn(
                      'mt-3 block h-0.5 rounded-full transition-all duration-300 motion-reduce:transition-none',
                      isFocused ? 'w-full bg-emerald-bright' : 'w-8 bg-line-strong group-hover:w-14 group-hover:bg-emerald/70',
                    )}
                  />
                </button>
              );
            })}
          </div>

          {/* Crisp SVG signal pipeline connector synced to active layer */}
          <div className="mt-4 overflow-hidden rounded-xl border border-line bg-panel/80 px-4 py-3">
            <svg
              viewBox="0 0 640 36"
              className="h-8 w-full"
              role="img"
              aria-label={`Encrypted request flow highlighting ${activeLayer.code} ${activeLayer.name}`}
            >
              <line x1="28" y1="18" x2="612" y2="18" stroke="currentColor" className="text-line-strong" strokeWidth="1.5" strokeDasharray="4 4" />
              <line
                x1="28"
                y1="18"
                x2={[28, 222, 418, 612][activeLayerIndex] ?? 612}
                y2="18"
                stroke="currentColor"
                className="text-emerald-bright transition-all duration-300"
                strokeWidth="2.5"
              />
              {[28, 222, 418, 612].map((cx, i) => {
                const activeNode = i === activeLayerIndex;
                return (
                  <g key={cx}>
                    <circle
                      cx={cx}
                      cy="18"
                      r={activeNode ? '8' : '6'}
                      className={cn('fill-panel', activeNode ? 'stroke-emerald-bright' : 'stroke-emerald/60')}
                      strokeWidth={activeNode ? '2.5' : '1.5'}
                    />
                    <circle cx={cx} cy="18" r={activeNode ? '3' : '2'} className={activeNode ? 'fill-emerald-bright' : 'fill-emerald/60'} />
                    <text
                      x={cx}
                      y="34"
                      textAnchor="middle"
                      className={cn('font-mono text-[9px]', activeNode ? 'fill-emerald-bright font-semibold' : 'fill-slate-muted')}
                    >
                      L{i + 1}
                    </text>
                  </g>
                );
              })}
            </svg>
            <div className="mt-1 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-muted">
              <span className="inline-flex items-center gap-1">
                <Lock className="size-3 text-emerald" aria-hidden="true" />
                Active: {activeLayer.code} · {activeLayer.name}
              </span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="size-3 text-emerald" aria-hidden="true" />
                TLS 1.3 · HMAC-SHA256 · Zero-Trust
              </span>
            </div>
          </div>
        </div>

        {/* Right: Capabilities summary + guarantees + action */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-line bg-panel/95 p-5 sm:p-6">
          <div>
            <p className="text-sm leading-relaxed text-slate-muted">{active.summary}</p>
            <ul className="mt-5 space-y-2.5">
              {active.guarantees.map((item) => (
                <li key={item} className="flex items-start gap-2.5 text-xs text-ink">
                  <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-bright" aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-5 flex flex-wrap gap-1.5 border-t border-line pt-4">
              {active.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-md border border-line bg-canvas px-2.5 py-1 font-mono text-[11px] text-slate-muted"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>

          <Link
            to={`/quote?service=${encodeURIComponent(active.serviceParam)}`}
            className="inline-flex min-h-[44px] items-center justify-between rounded-xl border border-emerald/50 bg-emerald/10 px-4 py-2.5 text-sm font-semibold text-emerald-bright transition-colors hover:bg-emerald hover:text-[#04140E]"
          >
            <span>Scope {active.label}</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
