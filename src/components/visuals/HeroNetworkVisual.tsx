import { motion, useReducedMotion } from 'framer-motion';
import { Cpu, Database, Globe, Layers, ShieldCheck } from 'lucide-react';

const nodes = [
  {
    id: 'client',
    label: 'Web & Mobile UI',
    sub: 'React · TypeScript · Flutter',
    icon: Globe,
    position: 'top-4 left-4',
  },
  {
    id: 'api',
    label: 'API & Workflow',
    sub: 'Node.js · Python · REST',
    icon: Layers,
    position: 'top-4 right-4',
  },
  {
    id: 'ai',
    label: 'AI & Automation',
    sub: 'AI APIs · Pipelines',
    icon: Cpu,
    position: 'bottom-20 left-4',
  },
  {
    id: 'data',
    label: 'Cloud & Data',
    sub: 'PostgreSQL · Supabase',
    icon: Database,
    position: 'bottom-20 right-4',
  },
];

/**
 * Custom architectural network visual illustrating connected software systems.
 * Uses a stacked card layout on narrow mobile screens and a connected node graph on >=640px screens.
 */
export function HeroNetworkVisual() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="relative mx-auto w-full max-w-xl overflow-hidden rounded-2xl border border-[#1E293B] bg-[#101827]/75 p-4 shadow-[0_24px_80px_-24px_rgba(16,185,129,0.25)] backdrop-blur-md sm:p-6"
      aria-label="ALGOTECH connected software architecture diagram"
    >
      <div className="bg-tech-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
      <div
        className="pointer-events-none absolute -top-24 left-1/2 h-48 w-72 -translate-x-1/2 rounded-full bg-[#10B981]/15 blur-3xl"
        aria-hidden="true"
      />

      {/* Header bar */}
      <div className="relative z-10 flex items-center justify-between gap-2 border-b border-[#1E293B] pb-3">
        <div className="flex min-w-0 items-center gap-2">
          <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#34D399]" aria-hidden="true" />
          <span className="truncate font-mono text-[11px] font-medium tracking-wider text-[#F8FAFC] sm:text-xs">
            SYSTEM ARCHITECTURE // CORE
          </span>
        </div>
        <span className="shrink-0 rounded-md border border-[#10B981]/30 bg-[#10B981]/10 px-2 py-0.5 font-mono text-[11px] font-medium text-[#34D399]">
          TYPE-SAFE
        </span>
      </div>

      {/* Mobile stacked layout (< 640px): zero text truncation or overlap */}
      <div className="relative z-10 mt-4 space-y-2.5 sm:hidden">
        <div className="grid grid-cols-1 gap-2.5">
          {nodes.map((node) => {
            const Icon = node.icon;
            return (
              <div
                key={node.id}
                className="flex items-center gap-3 rounded-xl border border-[#1E293B] bg-[#090B10]/95 p-3 shadow-md"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#34D399]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC]">{node.label}</p>
                  <p className="font-mono text-[11px] text-[#94A3B8]">{node.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/30 bg-[#090B10]/95 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#F8FAFC]">Validation, Security &amp; QA</span>
          </div>
          <span className="font-mono text-[10px] text-[#34D399]">ALGO CORE</span>
        </div>
      </div>

      {/* Connected node network (>= 640px) */}
      <div className="relative z-10 mt-4 hidden h-[330px] sm:block">
        <svg
          viewBox="0 0 480 320"
          fill="none"
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden="true"
        >
          <path d="M110 64 C165 64, 185 112, 240 140" stroke="#10B981" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M370 64 C315 64, 295 112, 240 140" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M110 205 C165 205, 185 168, 240 140" stroke="#34D399" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M370 205 C315 205, 295 168, 240 140" stroke="#10B981" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d="M240 140 L240 264" stroke="#10B981" strokeOpacity="0.6" strokeWidth="1.5" />

          {!prefersReducedMotion && (
            <>
              <motion.circle
                r="3.5"
                fill="#34D399"
                animate={{ cx: [110, 240], cy: [64, 140], opacity: [0.2, 1, 0.2] }}
                transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.circle
                r="3.5"
                fill="#10B981"
                animate={{ cx: [370, 240], cy: [64, 140], opacity: [0.2, 1, 0.2] }}
                transition={{ duration: 3.1, delay: 0.6, repeat: Infinity, ease: 'easeInOut' }}
              />
              <motion.circle
                r="3.5"
                fill="#34D399"
                animate={{ cx: [240, 370], cy: [140, 205], opacity: [0.2, 1, 0.2] }}
                transition={{ duration: 2.9, delay: 1.1, repeat: Infinity, ease: 'easeInOut' }}
              />
            </>
          )}
        </svg>

        {nodes.map((node) => {
          const Icon = node.icon;
          return (
            <div
              key={node.id}
              className={`absolute ${node.position} w-[42%] max-w-[205px] rounded-xl border border-[#1E293B] bg-[#090B10]/95 p-3 shadow-lg`}
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#10B981]/15 text-[#34D399]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#F8FAFC]">{node.label}</p>
                  <p className="font-mono text-[10px] text-[#94A3B8]">{node.sub}</p>
                </div>
              </div>
            </div>
          );
        })}

        {/* Central orchestration core */}
        <div className="absolute top-[43%] left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#34D399]/50 bg-[#090B10] shadow-[0_0_32px_rgba(16,185,129,0.35)]">
            <span className="font-display text-sm font-bold tracking-wider text-[#34D399]">ALGO</span>
          </div>
        </div>

        {/* Security & QA baseline bar */}
        <div className="absolute right-3 bottom-2 left-3 flex items-center justify-between gap-2 rounded-xl border border-[#10B981]/30 bg-[#090B10]/95 px-3 py-2.5">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0 text-[#34D399]" aria-hidden="true" />
            <span className="text-xs font-medium text-[#F8FAFC]">
              Validation, Security &amp; Automated QA
            </span>
          </div>
          <span className="font-mono text-[11px] text-[#94A3B8]">WCAG 2.2 · CI/CD</span>
        </div>
      </div>
    </div>
  );
}
