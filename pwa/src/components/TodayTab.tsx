'use client';

import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Brain,
  CheckCircle2,
  Compass,
  Cpu,
  Flame,
  GitBranch,
  Headphones,
  Play,
} from 'lucide-react';
import type { Lesson, QuizQuestion, StudyState } from '@/lib/types';
import type { TabId } from './BottomNav';

interface TodayTabProps {
  studyState: StudyState;
  lessons: Lesson[];
  quizBank: QuizQuestion[];
  dueQuizCount: number;
  mediaCount: number;
  onOpenLesson: (lesson: Lesson) => void;
  onNavigate: (tab: TabId) => void;
}

const DAILY_GOAL_MINUTES = 15;

function getLast7Days(dailyMinutes: Record<string, number>) {
  const days: { key: string; label: string; minutes: number }[] = [];
  const weekdayFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'short' });
  const now = new Date();

  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now);
    d.setDate(now.getDate() - offset);
    const key = d.toISOString().slice(0, 10);
    days.push({
      key,
      label: offset === 0 ? 'Today' : weekdayFmt.format(d).slice(0, 2),
      minutes: dailyMinutes[key] ?? 0,
    });
  }
  return days;
}

export function TodayTab({
  studyState,
  lessons,
  quizBank,
  dueQuizCount,
  mediaCount,
  onOpenLesson,
  onNavigate,
}: TodayTabProps) {
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayMinutes = studyState.daily_minutes[todayKey] ?? 0;
  const progressPct = Math.min(100, Math.round((todayMinutes / DAILY_GOAL_MINUTES) * 100));

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (progressPct / 100) * circumference;

  const weekDays = getLast7Days(studyState.daily_minutes);
  const maxWeekMinutes = Math.max(DAILY_GOAL_MINUTES, ...weekDays.map((d) => d.minutes));

  let unseenCount = 0;
  let learningCount = 0;
  let matureCount = 0;
  for (const q of quizBank) {
    const card = studyState.srs_cards[q.id];
    if (!card || card.repetitions === 0) {
      unseenCount++;
    } else if (card.intervalDays >= 7) {
      matureCount++;
    } else {
      learningCount++;
    }
  }
  const totalQuiz = Math.max(1, quizBank.length);

  // Separate unread lessons from completed lessons so we never loop endlessly on lessons[0]
  const unreadLessons = lessons.filter(
    (l) => !studyState.completed_lessons.includes(l.slug)
  );
  const nextUnread = unreadLessons[0] ?? null;
  const upcomingQueue = unreadLessons.slice(1, 4);

  const hasDiagram = nextUnread?.bodyMarkdown.includes('```mermaid') ?? false;
  const hasChart = nextUnread?.bodyMarkdown.includes('```chart') ?? false;
  const hasSim = nextUnread?.bodyMarkdown.includes('```walkthrough') ?? false;

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      {/* Radial 15-minute daily loop gauge + 7-day activity chart */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-surface to-card p-5 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="relative h-20 w-20 shrink-0">
              <svg viewBox="0 0 84 84" className="h-20 w-20 -rotate-90">
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke="rgba(255,255,255,0.08)"
                  strokeWidth="7"
                />
                <circle
                  cx="42"
                  cy="42"
                  r={radius}
                  fill="none"
                  stroke={progressPct >= 100 ? '#34D399' : '#38BDF8'}
                  strokeWidth="7"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-sm font-bold text-white">{progressPct}%</span>
                <span className="text-[10px] text-slate-400">goal</span>
              </div>
            </div>

            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
                15-minute daily loop
              </p>
              <h2 className="mt-0.5 text-2xl font-bold text-white">
                {todayMinutes} / {DAILY_GOAL_MINUTES} min
              </h2>
              <p className="mt-1 text-xs text-slate-300">
                {todayMinutes >= DAILY_GOAL_MINUTES
                  ? 'Daily target complete.'
                  : `${DAILY_GOAL_MINUTES - todayMinutes} min left today.`}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center rounded-2xl bg-amber/15 px-3 py-2 text-amber">
            <Flame className="h-5 w-5" />
            <span className="mt-0.5 text-xs font-bold">{studyState.streak_days}d</span>
          </div>
        </div>

        <div className="mt-4 border-t border-white/10 pt-3.5">
          <div className="mb-2 flex items-center justify-between text-[11px] text-slate-400">
            <span>7-day study activity (min)</span>
            <span className="text-accent">Target: {DAILY_GOAL_MINUTES}m</span>
          </div>
          <div className="grid grid-cols-7 items-end gap-2 pt-1">
            {weekDays.map((d) => {
              const barH = Math.max(6, Math.round((d.minutes / maxWeekMinutes) * 44));
              const hitGoal = d.minutes >= DAILY_GOAL_MINUTES;
              return (
                <div key={d.key} className="flex flex-col items-center gap-1">
                  <span className="font-mono text-[10px] text-slate-400">
                    {d.minutes > 0 ? d.minutes : ''}
                  </span>
                  <div className="flex h-12 w-full items-end justify-center rounded-lg bg-ink/60 p-1">
                    <div
                      className={`w-full rounded-sm transition-all duration-300 ${
                        hitGoal
                          ? 'bg-mint'
                          : d.minutes > 0
                          ? 'bg-accent'
                          : 'bg-white/10'
                      }`}
                      style={{ height: `${barH}px` }}
                    />
                  </div>
                  <span
                    className={`text-[10px] ${
                      d.label === 'Today' ? 'font-bold text-white' : 'text-slate-400'
                    }`}
                  >
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Step 1 / Next Action Card (never repeats an already-completed card!) */}
      {nextUnread ? (
        <section className="rounded-3xl border border-white/10 bg-card p-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-semibold uppercase tracking-wider text-mint">
              Next concept card ({lessons.length - unreadLessons.length + 1} of {lessons.length})
            </span>
            <span className="font-semibold text-accent">{nextUnread.moduleId}</span>
          </div>
          <h3 className="mt-2 text-lg font-bold text-white">{nextUnread.title}</h3>
          <p className="mt-1 text-xs text-slate-400">
            Source: {nextUnread.sourceFile} • Relevance {nextUnread.relevanceScore}/5
          </p>

          {(hasDiagram || hasChart || hasSim) && (
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {hasDiagram && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent">
                  <GitBranch className="h-3 w-3" />
                  Diagram
                </span>
              )}
              {hasChart && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-mint/10 px-2 py-0.5 text-[11px] font-medium text-mint">
                  <BarChart3 className="h-3 w-3" />
                  Chart
                </span>
              )}
              {hasSim && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-amber/10 px-2 py-0.5 text-[11px] font-medium text-amber">
                  <Cpu className="h-3 w-3" />
                  Simulator
                </span>
              )}
            </div>
          )}

          <div className="mt-4 flex gap-2.5">
            <button
              type="button"
              onClick={() => onOpenLesson(nextUnread)}
              className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-accent py-3 text-sm font-semibold text-ink hover:bg-sky-300"
            >
              <BookOpen className="h-4 w-4" />
              Explore Visual Card
            </button>
            {nextUnread.audioFile && (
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

          {/* Upcoming runway queue so user sees upcoming cards immediately */}
          {upcomingQueue.length > 0 && (
            <div className="mt-4 border-t border-white/10 pt-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Up next in your study queue
              </p>
              <div className="space-y-1.5">
                {upcomingQueue.map((item) => (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => onOpenLesson(item)}
                    className="flex w-full items-center justify-between rounded-xl bg-surface/80 px-3 py-2 text-left text-xs text-slate-200 hover:bg-white/10"
                  >
                    <span className="truncate pr-2">
                      <span className="mr-2 font-mono text-[11px] text-accent">
                        {item.moduleId}
                      </span>
                      {item.title}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-500" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      ) : lessons.length > 0 ? (
        <section className="rounded-3xl border border-mint/30 bg-card p-5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-mint">
            <CheckCircle2 className="h-4 w-4" />
            <span>All {lessons.length} concept cards completed</span>
          </div>
          <h3 className="mt-1.5 text-lg font-bold text-white">
            {dueQuizCount > 0
              ? `Next step: lock in recall with ${dueQuizCount} due quiz cards`
              : 'Next step: reinforce via recall drill or commute audio'}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            You have finished reading every currently ingested card. Complete your daily loop with active recall below, or drop new notes/PDFs into <code className="rounded bg-white/10 px-1 py-0.5 text-accent">00_Inbox/Agent_Dev</code> for the 07:00 ingestion run.
          </p>

          <div className="mt-4 grid gap-2">
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="flex w-full items-center justify-between rounded-2xl bg-amber px-4 py-3 text-xs font-bold text-ink hover:bg-amber/90"
            >
              <span className="flex items-center gap-2">
                <Brain className="h-4 w-4" />
                {dueQuizCount > 0
                  ? `Review ${dueQuizCount} due SRS quiz cards`
                  : `Run spaced-repetition practice drill (${quizBank.length} cards)`}
              </span>
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onNavigate('path')}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Compass className="h-3.5 w-3.5 text-accent" />
                System Map ({lessons.length})
              </button>
              <button
                type="button"
                onClick={() => onNavigate('media')}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Headphones className="h-3.5 w-3.5 text-accent" />
                Audio ({mediaCount})
              </button>
            </div>
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-white/10 bg-card p-5 text-center text-sm text-slate-400">
          No lessons loaded yet. Connect Google Drive or try Demo Mode.
        </section>
      )}

      {/* SRS Retention Breakdown + Quick Navigation */}
      <section className="rounded-3xl border border-white/10 bg-card p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-white">Spaced-repetition retention curve</span>
          <span className="text-slate-400">{quizBank.length} cards</span>
        </div>

        <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-ink/80">
          {matureCount > 0 && (
            <div
              className="bg-mint transition-all"
              style={{ width: `${(matureCount / totalQuiz) * 100}%` }}
            />
          )}
          {learningCount > 0 && (
            <div
              className="bg-accent transition-all"
              style={{ width: `${(learningCount / totalQuiz) * 100}%` }}
            />
          )}
          {unseenCount > 0 && (
            <div
              className="bg-amber/70 transition-all"
              style={{ width: `${(unseenCount / totalQuiz) * 100}%` }}
            />
          )}
        </div>

        <div className="mt-2 flex justify-between text-[11px] text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-mint" />
            Mature ({matureCount})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-accent" />
            Learning ({learningCount})
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber/70" />
            New ({unseenCount})
          </span>
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('quiz')}
            className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-surface/80 p-3 text-left transition-colors hover:border-accent/40"
          >
            <div className="rounded-xl bg-amber/15 p-2 text-amber">
              <Brain className="h-4 w-4" />
            </div>
            <div>
              <p className="text-base font-bold leading-none text-white">{dueQuizCount}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Due SRS cards</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('media')}
            className="flex items-center gap-2.5 rounded-2xl border border-white/10 bg-surface/80 p-3 text-left transition-colors hover:border-accent/40"
          >
            <div className="rounded-xl bg-accent/15 p-2 text-accent">
              <Headphones className="h-4 w-4" />
            </div>
            <div>
              <p className="text-base font-bold leading-none text-white">{mediaCount}</p>
              <p className="mt-0.5 text-[11px] text-slate-400">Commute tracks</p>
            </div>
          </button>
        </div>
      </section>
    </div>
  );
}
