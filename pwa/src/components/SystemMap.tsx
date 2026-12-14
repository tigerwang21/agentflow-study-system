'use client';

import type { CurriculumModule, Lesson, ModuleId } from '@/lib/types';

interface SystemMapProps {
  modules: CurriculumModule[];
  lessons: Lesson[];
  completedLessons: string[];
  selectedModule: ModuleId | 'all';
  onSelectModule: (mod: ModuleId | 'all') => void;
}

const SHORT_NAMES: Record<ModuleId, string> = {
  'mod-1': '1. Loops',
  'mod-2': '2. Tools',
  'mod-3': '3. Memory',
  'mod-4': '4. Multi-Agent',
  'mod-5': '5. Evals',
  'mod-6': '6. Prod Ops',
};

const NODE_COORDS: Record<ModuleId, { x: number; y: number }> = {
  'mod-1': { x: 62, y: 38 },
  'mod-2': { x: 180, y: 38 },
  'mod-3': { x: 298, y: 38 },
  'mod-4': { x: 298, y: 112 },
  'mod-5': { x: 180, y: 112 },
  'mod-6': { x: 62, y: 112 },
};

const EDGES: [ModuleId, ModuleId][] = [
  ['mod-1', 'mod-2'],
  ['mod-2', 'mod-3'],
  ['mod-3', 'mod-4'],
  ['mod-4', 'mod-5'],
  ['mod-5', 'mod-6'],
];

export function SystemMap({
  modules,
  lessons,
  completedLessons,
  selectedModule,
  onSelectModule,
}: SystemMapProps) {
  const completedSet = new Set(completedLessons);

  const getModuleStats = (id: ModuleId) => {
    const modLessons = lessons.filter((l) => l.moduleId === id);
    const done = modLessons.filter((l) => completedSet.has(l.slug)).length;
    const pct = modLessons.length > 0 ? Math.round((done / modLessons.length) * 100) : 0;
    return { total: modLessons.length, done, pct };
  };

  return (
    <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-surface to-card p-4 shadow-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Agent system architecture map
          </p>
          <p className="mt-0.5 text-xs text-slate-300">
            Tap any layer in the pipeline to filter its concept cards
          </p>
        </div>
        {selectedModule !== 'all' && (
          <button
            type="button"
            onClick={() => onSelectModule('all')}
            className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-slate-200 hover:bg-white/20"
          >
            Show all
          </button>
        )}
      </div>

      <div className="mt-3 overflow-hidden rounded-2xl bg-ink/80 p-2">
        <svg viewBox="0 0 360 150" className="h-auto w-full select-none" role="img" aria-label="Six-module agent architecture pipeline">
          <defs>
            <marker
              id="af-arrow"
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#38BDF8" opacity="0.75" />
            </marker>
          </defs>

          {/* Directed architecture edges */}
          {EDGES.map(([from, to]) => {
            const a = NODE_COORDS[from];
            const b = NODE_COORDS[to];
            let x1 = a.x;
            let y1 = a.y;
            let x2 = b.x;
            let y2 = b.y;

            if (a.y === b.y && a.x < b.x) {
              x1 += 46;
              x2 -= 48;
            } else if (a.y === b.y && a.x > b.x) {
              x1 -= 46;
              x2 += 48;
            } else if (a.x === b.x) {
              y1 += 23;
              y2 -= 25;
            }

            return (
              <line
                key={`${from}-${to}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke="#38BDF8"
                strokeOpacity={0.5}
                strokeWidth={1.75}
                strokeDasharray="3 3"
                markerEnd="url(#af-arrow)"
              />
            );
          })}

          {/* Feedback loop edge from Prod Ops back to Agent Loops */}
          <path
            d="M 62 89 L 62 63"
            stroke="#34D399"
            strokeOpacity={0.45}
            strokeWidth={1.5}
            strokeDasharray="2 3"
            markerEnd="url(#af-arrow)"
          />

          {/* Interactive pipeline nodes */}
          {modules.map((mod) => {
            const pos = NODE_COORDS[mod.id];
            if (!pos) return null;
            const stats = getModuleStats(mod.id);
            const isSelected = selectedModule === mod.id;
            const isComplete = stats.total > 0 && stats.done === stats.total;

            const stroke = isSelected
              ? '#38BDF8'
              : isComplete
              ? '#34D399'
              : stats.total > 0
              ? '#475569'
              : '#1E293B';

            const fill = isSelected
              ? '#172E4D'
              : isComplete
              ? '#0F2E2A'
              : '#18223D';

            return (
              <g
                key={mod.id}
                onClick={() => onSelectModule(isSelected ? 'all' : mod.id)}
                className="cursor-pointer"
                role="button"
                aria-label={`Filter by ${mod.title}`}
              >
                <rect
                  x={pos.x - 45}
                  y={pos.y - 22}
                  width={90}
                  height={44}
                  rx={10}
                  fill={fill}
                  stroke={stroke}
                  strokeWidth={isSelected ? 2.2 : 1.4}
                />
                <text
                  x={pos.x}
                  y={pos.y - 3}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="9.5"
                  fontWeight="700"
                >
                  {SHORT_NAMES[mod.id]}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + 11}
                  textAnchor="middle"
                  fill={isComplete ? '#34D399' : '#94A3B8'}
                  fontSize="8.5"
                  fontWeight="600"
                >
                  {stats.total > 0 ? `${stats.done}/${stats.total} cards` : 'Pending'}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </section>
  );
}
