import { Database, Lock, MonitorSmartphone, Server, ShieldCheck, Sparkles } from 'lucide-react';

/**
 * Illustrative architectural schematic for the separated commercial source-code edition.
 * Intentionally avoids private client screenshots, client branding, or fabricated UI metrics.
 */
export function BusinessMgmtSchematic({ provenance }: { provenance: string }) {
  return (
    <figure className="overflow-hidden rounded-2xl border border-line bg-canvas p-5 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-bright">
          Reference Architecture Topology
        </span>
        <span className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-mono text-[10px] text-slate-muted">
          Illustrative Schematic · Zero Client Data
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2 text-emerald-bright">
            <MonitorSmartphone className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Client Layer</span>
          </div>
          <p className="mt-2 font-display text-sm font-semibold text-ink">React + TypeScript</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-muted">
            Web interface + Tauri v2 desktop wrapper source (native binaries excluded &amp; unverified).
          </p>
        </div>

        <div className="rounded-xl border border-emerald/40 bg-emerald/8 p-4">
          <div className="flex items-center gap-2 text-emerald-bright">
            <Server className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">API &amp; Logic</span>
          </div>
          <p className="mt-2 font-display text-sm font-semibold text-ink">FastAPI + Python</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-muted">
            Auth checks, role/tenant isolation, CRUD endpoints, and backend-only AI hooks.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-panel p-4">
          <div className="flex items-center gap-2 text-emerald-bright">
            <Database className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider">Data Layer</span>
          </div>
          <p className="mt-2 font-display text-sm font-semibold text-ink">PostgreSQL 17 + pgvector</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-muted">
            Buyer-provisioned relational schema, migrations &amp; synthetic seed instructions.
          </p>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-obsidian px-3.5 py-2.5 text-xs text-slate-muted">
          <Lock className="mt-0.5 size-3.5 shrink-0 text-emerald-bright" aria-hidden="true" />
          <span>
            <strong className="text-ink">Buyer-owned secrets:</strong> Hosting, database credentials &amp; AI keys are provisioned separately by the buyer.
          </span>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-line bg-obsidian px-3.5 py-2.5 text-xs text-slate-muted">
          <Sparkles className="mt-0.5 size-3.5 shrink-0 text-emerald-bright" aria-hidden="true" />
          <span>
            <strong className="text-ink">No LoRA weights:</strong> Proprietary fine-tuned adapters &amp; client data are strictly excluded.
          </span>
        </div>
      </div>

      <figcaption className="mt-4 flex items-start gap-2 text-xs text-slate-muted">
        <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-emerald" aria-hidden="true" />
        <span>{provenance}</span>
      </figcaption>
    </figure>
  );
}
