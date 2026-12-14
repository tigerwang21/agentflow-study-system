'use client';

import { BookOpen, Brain, Flame, Headphones, Play } from 'lucide-react';
import type { Lesson, StudyState } from '@/lib/types';
import type { TabId } from './BottomNav';

interface TodayTabProps {
  studyState: StudyState;
  lessons: Lesson[];
  dueQuizCount: number;
  mediaCount: number;
  onOpenLesson: (lesson: Lesson) => void;
  onNavigate: (tab: TabId) => void;
}

const DAILY_GOAL_MINUTES = 15;

export function TodayTab({
  studyState,
  lessons,
  dueQuizCount,
  mediaCount,
  onOpenLesson,
  onNavigate,
}: TodayTabProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMinutes = studyState.daily_minutes[todayKey] ?? 0;
  const progressPct = Math.min(100, Math.round((todayMinutes / DAILY_GOAL_MINUTES) * 100));

  const nextLesson =
    lessons.find((l) => !studyState.completed_lessons.includes(l.slug)) ?? lessons[0] ?? null;

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      {/* 15-minute daily loop card */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-surface to-card p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-accent">
              15-minute daily loop
            </p>
            <h2 className="mt-1 text-2xl font-bold text-white">
              {todayMinutes} / {DAILY_GOAL_MINUTES} min
            </h2>
          </div>
          <div className="flex items-center gap-1.5 rounded-2xl bg-amber/15 px-3 py-2 text-amber">
            <Flame className="h-5 w-5" />
            <span className="text-sm font-bold">{studyState.streak_days}d streak</span>
          </div>
        </div>

        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-gradient-to-r from-accent to-mint transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-slate-300">
          {todayMinutes >= DAILY_GOAL_MINUTES
            ? 'Daily target reached. Keep momentum with a quick spaced-repetition review.'
            : `${DAILY_GOAL_MINUTES - todayMinutes} minutes remaining to close today's loop.`}
        </p>
      </section>

      {/* Quick stats */}
      <section className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('quiz')}
          className="flex flex-col items-start rounded-2xl border border-white/10 bg-card p-4 text-left transition-colors hover:border-accent/40"
        >
          <div className="rounded-xl bg-amber/15 p-2 text-amber">
            <Brain className="h-5 w-5" />
          </div>
          <span className="mt-3 text-xl font-bold text-white">{dueQuizCount}</span>
          <span className="text-xs text-slate-400">Due SRS cards</span>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('media')}
          className="flex flex-col items-start rounded-2xl border border-white/10 bg-card p-4 text-left transition-colors hover:border-accent/40"
        >
          <div className="rounded-xl bg-accent/15 p-2 text-accent">
            <Headphones className="h-5 w-5" />
          </div>
          <span className="mt-3 text-xl font-bold text-white">{mediaCount}</span>
          <span className="text-xs text-slate-400">Commute tracks</span>
        </button>
      </section>

      {/* Next recommended lesson */}
      {nextLesson ? (
        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-mint">
              Recommended next
            </span>
            <span>{nextLesson.moduleId}</span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-white">{nextLesson.title}</h3>
          <p className="mt-1 text-xs text-slate-400">
            Source: {nextLesson.sourceFile} • Relevance {nextLesson.relevanceScore}/5
          </p>
          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson)}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-3 text-sm font-semibold text-ink hover:bg-sky-300"
            >
              <BookOpen className="h-4 w-4" />
              Read Card
            </button>
            {nextLesson.audioFile && (
              <button
                type="button"
                onClick={() => onNavigate('media')}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 px-4 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                <Play className="h-4 w-4" />
                Audio
              </button>
            )}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-white/10 bg-card p-5 text-center text-sm text-slate-400">
          No lessons loaded yet. Connect Google Drive or try Demo Mode.
        </section>
      )}
    </div>
  );
}
