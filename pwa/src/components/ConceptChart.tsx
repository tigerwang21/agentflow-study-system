'use client';

import { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import type { ConceptChartSpec } from '@/lib/types';

interface ConceptChartProps {
  spec: ConceptChartSpec;
}

export function ConceptChart({ spec }: ConceptChartProps) {
  const defaultIdx = Math.max(
    0,
    spec.items.findIndex((i) => i.highlight)
  );
  const [selectedIdx, setSelectedIdx] = useState<number>(defaultIdx);

  const computedMax =
    spec.maxValue ?? Math.max(...spec.items.map((item) => item.value), 1);

  const activeItem = spec.items[selectedIdx] ?? spec.items[0];

  return (
    <div className="my-4 rounded-2xl border border-mint/25 bg-surface/95 p-4 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-mint">
            <BarChart3 className="h-3.5 w-3.5" />
            <span>{spec.metricLabel}</span>
          </div>
          <h3 className="mt-1 text-sm font-bold text-white">{spec.title}</h3>
          {spec.subtitle && (
            <p className="mt-0.5 text-xs text-slate-400">{spec.subtitle}</p>
          )}
        </div>
        <span className="shrink-0 rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-slate-400">
          Tap bar to inspect
        </span>
      </div>

      <div className="mt-4 space-y-2.5">
        {spec.items.map((item, idx) => {
          const pct = Math.max(4, Math.min(100, Math.round((item.value / computedMax) * 100)));
          const isSelected = idx === selectedIdx;
          const barColour = item.highlight
            ? 'from-mint to-accent'
            : isSelected
            ? 'from-accent to-sky-400'
            : 'from-slate-500 to-slate-400';

          return (
            <button
              key={item.label}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`block w-full rounded-xl border p-2.5 text-left transition-all ${
                isSelected
                  ? 'border-accent/50 bg-card shadow-md'
                  : 'border-white/5 bg-ink/50 hover:border-white/15'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-100">{item.label}</span>
                <span
                  className={`font-mono font-bold ${
                    item.highlight ? 'text-mint' : 'text-accent'
                  }`}
                >
                  {item.value}
                  {item.unit ? ` ${item.unit}` : ''}
                </span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full bg-gradient-to-r ${barColour} transition-all duration-500`}
                  style={{ width: `${pct}%` }}
                />
              </div>
            </button>
          );
        })}
      </div>

      {activeItem && (
        <div className="mt-3 rounded-xl border border-white/10 bg-ink/80 p-3 text-xs leading-relaxed text-slate-200">
          <span className="font-semibold text-accent">{activeItem.label}: </span>
          {activeItem.note}
        </div>
      )}
    </div>
  );
}
