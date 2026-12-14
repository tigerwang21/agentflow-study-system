'use client';

import { useState } from 'react';
import { ChevronLeft, ChevronRight, Cpu, RotateCcw } from 'lucide-react';
import type { WalkthroughSpec } from '@/lib/types';

interface InteractiveWalkthroughProps {
  spec: WalkthroughSpec;
}

export function InteractiveWalkthrough({ spec }: InteractiveWalkthroughProps) {
  const [stepIdx, setStepIdx] = useState(0);
  const total = spec.steps.length;
  const current = spec.steps[stepIdx];

  if (!current) return null;

  const loadColour =
    (current.loadPct ?? 0) > 80
      ? 'bg-rose-400'
      : (current.loadPct ?? 0) > 55
      ? 'bg-amber'
      : 'bg-mint';

  return (
    <div className="my-4 rounded-2xl border border-amber/25 bg-surface/95 p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-amber">
            <Cpu className="h-3.5 w-3.5" />
            <span>Interactive execution trace</span>
          </div>
          <h3 className="mt-1 text-sm font-bold text-white">{spec.title}</h3>
          {spec.subtitle && (
            <p className="mt-0.5 text-xs text-slate-400">{spec.subtitle}</p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-amber/15 px-2.5 py-0.5 font-mono text-xs font-bold text-amber">
          {stepIdx + 1} / {total}
        </span>
      </div>

      {/* Step selector rail */}
      <div className="mt-3 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}>
        {spec.steps.map((s, idx) => (
          <button
            key={`${s.stage}-${idx}`}
            type="button"
            aria-label={`Jump to step ${idx + 1}: ${s.stage}`}
            onClick={() => setStepIdx(idx)}
            className={`h-2 rounded-full transition-all ${
              idx === stepIdx
                ? 'bg-amber'
                : idx < stepIdx
                ? 'bg-mint/70'
                : 'bg-white/10 hover:bg-white/25'
            }`}
          />
        ))}
      </div>

      {/* Active step state card */}
      <div className="mt-3 rounded-xl border border-white/10 bg-ink/85 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
              {current.actor}
            </span>
            <span className="text-xs font-bold text-white">{current.stage}</span>
          </div>
          <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 font-mono text-[11px] text-slate-200">
            {current.badge}
          </span>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-200">{current.detail}</p>

        {typeof current.loadPct === 'number' && (
          <div className="mt-3">
            <div className="flex justify-between text-[11px] text-slate-400">
              <span>{spec.loadLabel ?? 'Context / budget load'}</span>
              <span className="font-mono text-slate-200">{current.loadPct}%</span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={`h-full rounded-full ${loadColour} transition-all duration-300`}
                style={{ width: `${Math.max(2, Math.min(100, current.loadPct))}%` }}
              />
            </div>
          </div>
        )}

        {current.payload && (
          <pre className="mt-3 overflow-x-auto rounded-lg border border-white/10 bg-black/50 p-2.5 font-mono text-[11px] leading-snug text-sky-300">
            {current.payload}
          </pre>
        )}
      </div>

      {/* Stepper buttons */}
      <div className="mt-3 flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={stepIdx === 0}
          onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 rounded-xl bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/10 disabled:opacity-35"
        >
          <ChevronLeft className="h-4 w-4" />
          Previous
        </button>

        <button
          type="button"
          onClick={() => setStepIdx(0)}
          aria-label="Reset simulation"
          className="inline-flex items-center gap-1 rounded-xl bg-white/5 px-2.5 py-2 text-xs text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>

        <button
          type="button"
          disabled={stepIdx === total - 1}
          onClick={() => setStepIdx((i) => Math.min(total - 1, i + 1))}
          className="inline-flex items-center gap-1 rounded-xl bg-amber/20 px-3.5 py-2 text-xs font-semibold text-amber hover:bg-amber/30 disabled:opacity-35"
        >
          Next step
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
