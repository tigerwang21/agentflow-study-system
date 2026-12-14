'use client';

import { useState } from 'react';
import {
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Circle,
  Cpu,
  GitBranch,
  Headphones,
} from 'lucide-react';
import type { Curriculum, Lesson, ModuleId } from '@/lib/types';
import { SystemMap } from './SystemMap';

interface PathTabProps {
  curriculum: Curriculum;
  lessons: Lesson[];
  completedLessons: string[];
  onOpenLesson: (lesson: Lesson) => void;
}

export function PathTab({
  curriculum,
  lessons,
  completedLessons,
  onOpenLesson,
}: PathTabProps) {
  const [selectedModule, setSelectedModule] = useState<ModuleId | 'all'>('all');
  const completedSet = new Set(completedLessons);

  const sortedModules = curriculum.modules.slice().sort((a, b) => a.order - b.order);
  const visibleModules =
    selectedModule === 'all'
      ? sortedModules
      : sortedModules.filter((m) => m.id === selectedModule);

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      <div className="px-1">
        <h2 className="text-lg font-bold text-white">{curriculum.title}</h2>
        <p className="text-xs text-slate-400">
          {completedLessons.length} of {lessons.length} concept cards completed
        </p>
      </div>

      {/* Interactive 6-module system architecture diagram */}
      <SystemMap
        modules={sortedModules}
        lessons={lessons}
        completedLessons={completedLessons}
        selectedModule={selectedModule}
        onSelectModule={setSelectedModule}
      />

      {visibleModules.map((mod) => {
        const modLessons = lessons.filter((l) => l.moduleId === mod.id);
        const doneCount = modLessons.filter((l) => completedSet.has(l.slug)).length;

        return (
          <section
            key={mod.id}
            className="rounded-3xl border border-white/10 bg-card p-4 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                  {mod.id}
                </span>
                <h3 className="text-base font-bold text-white">{mod.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{mod.description}</p>
              </div>
              <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold text-slate-200">
                {doneCount}/{modLessons.length}
              </span>
            </div>

            {modLessons.length > 0 ? (
              <div className="mt-3 space-y-2">
                {modLessons.map((lesson) => {
                  const done = completedSet.has(lesson.slug);
                  const hasDiagram = lesson.bodyMarkdown.includes('```mermaid');
                  const hasChart = lesson.bodyMarkdown.includes('```chart');
                  const hasSim = lesson.bodyMarkdown.includes('```walkthrough');

                  return (
                    <button
                      key={lesson.slug}
                      type="button"
                      onClick={() => onOpenLesson(lesson)}
                      className="flex w-full items-center justify-between rounded-2xl border border-white/5 bg-surface/80 px-3.5 py-3 text-left transition-colors hover:border-accent/40"
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2.5">
                          {done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-mint" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-slate-500" />
                          )}
                          <span className="truncate text-sm font-medium text-slate-100">
                            {lesson.title}
                          </span>
                        </div>

                        {(hasDiagram || hasChart || hasSim || lesson.audioFile) && (
                          <div className="mt-1.5 flex flex-wrap gap-1.5 pl-6">
                            {hasDiagram && (
                              <span className="inline-flex items-center gap-1 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">
                                <GitBranch className="h-2.5 w-2.5" />
                                Diagram
                              </span>
                            )}
                            {hasChart && (
                              <span className="inline-flex items-center gap-1 rounded bg-mint/10 px-1.5 py-0.5 text-[10px] text-mint">
                                <BarChart3 className="h-2.5 w-2.5" />
                                Chart
                              </span>
                            )}
                            {hasSim && (
                              <span className="inline-flex items-center gap-1 rounded bg-amber/10 px-1.5 py-0.5 text-[10px] text-amber">
                                <Cpu className="h-2.5 w-2.5" />
                                Simulator
                              </span>
                            )}
                            {lesson.audioFile && (
                              <span className="inline-flex items-center gap-1 rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-slate-300">
                                <Headphones className="h-2.5 w-2.5" />
                                Audio
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="mt-3 text-xs italic text-slate-500">
                No cards ingested for this module yet.
              </p>
            )}
          </section>
        );
      })}
    </div>
  );
}
