'use client';

import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, Play, RotateCcw, X } from 'lucide-react';
import { formatIntervalPreview, getDueQuestions } from '@/lib/srs';
import type { Lesson, QuizQuestion, SRSRating, StudyState } from '@/lib/types';

interface QuizTabProps {
  questions: QuizQuestion[];
  studyState: StudyState;
  focusedLesson: Lesson | null;
  nextUnreadLesson: Lesson | null;
  onClearFocusedLesson: () => void;
  onOpenLesson: (lesson: Lesson) => void;
  onRateQuestion: (questionId: string, rating: SRSRating) => void;
}

const RATINGS: { rating: SRSRating; style: string }[] = [
  { rating: 'Again', style: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  { rating: 'Hard', style: 'bg-amber/20 text-amber border-amber/40' },
  { rating: 'Good', style: 'bg-accent/20 text-accent border-accent/40' },
  { rating: 'Easy', style: 'bg-mint/20 text-mint border-mint/40' },
];

export function QuizTab({
  questions,
  studyState,
  focusedLesson,
  nextUnreadLesson,
  onClearFocusedLesson,
  onOpenLesson,
  onRateQuestion,
}: QuizTabProps) {
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [cramQueue, setCramQueue] = useState<QuizQuestion[]>([]);

  // If user jumped here via "Quiz this card", load that lesson's questions into an immediate drill queue
  useEffect(() => {
    if (focusedLesson) {
      const matching = questions.filter((q) => q.lesson_slug === focusedLesson.slug);
      setCramQueue(matching);
      setSelectedOption(null);
      setRevealed(false);
    }
  }, [focusedLesson, questions]);

  const dueQuestions = getDueQuestions(questions, studyState);
  const activeQueue = cramQueue.length > 0 ? cramQueue : dueQuestions;
  const current = activeQueue[0] ?? null;

  const handleRate = (rating: SRSRating) => {
    if (!current) return;
    onRateQuestion(current.id, rating);
    if (cramQueue.length > 0) {
      const remaining = cramQueue.slice(1);
      setCramQueue(remaining);
      if (remaining.length === 0 && focusedLesson) {
        onClearFocusedLesson();
      }
    }
    setSelectedOption(null);
    setRevealed(false);
  };

  if (!current) {
    return (
      <div className="space-y-4 px-4 pb-28 pt-6">
        <div className="rounded-3xl border border-mint/30 bg-card p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-mint" />
          <h2 className="mt-3 text-lg font-bold text-white">All due cards reviewed</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-300">
            Every due card in your spaced-repetition queue is scheduled ({questions.length} total cards in bank).
          </p>

          <div className="mt-5 grid gap-2.5">
            {nextUnreadLesson && (
              <button
                type="button"
                onClick={() => onOpenLesson(nextUnreadLesson)}
                className="flex w-full items-center justify-between rounded-2xl bg-accent px-4 py-3 text-left text-xs font-bold text-ink hover:bg-sky-300"
              >
                <span className="flex items-center gap-2 truncate pr-2">
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    Next unread card: {nextUnreadLesson.title}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0" />
              </button>
            )}

            {questions.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setCramQueue(questions);
                  setSelectedOption(null);
                  setRevealed(false);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-semibold text-white hover:bg-white/10"
              >
                <Play className="h-3.5 w-3.5 text-amber" />
                Practice recall drill ({questions.length} cards)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const cardState = studyState.srs_cards[current.id];

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      {focusedLesson && cramQueue.length > 0 && (
        <div className="flex items-center justify-between rounded-2xl border border-amber/30 bg-amber/10 px-3.5 py-2 text-xs text-amber">
          <span className="truncate pr-2 font-medium">
            Card quiz: {focusedLesson.title} ({cramQueue.length} left)
          </span>
          <button
            type="button"
            aria-label="Clear lesson quiz filter"
            onClick={() => {
              setCramQueue([]);
              onClearFocusedLesson();
            }}
            className="rounded-lg p-0.5 hover:bg-white/10"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span>
          {cramQueue.length > 0
            ? `${cramQueue.length} remaining in drill`
            : `${dueQuestions.length} due now`}
        </span>
        <span className="uppercase tracking-wider text-accent">{current.module_id}</span>
      </div>

      <section className="rounded-3xl border border-white/10 bg-card p-5 shadow-xl">
        <h2 className="text-base font-bold leading-snug text-white">{current.question}</h2>

        <div className="mt-4 space-y-2.5">
          {current.options.map((opt) => {
            const isSelected = selectedOption === opt;
            const isCorrect = opt === current.answer;
            let optStyle = 'border-white/10 bg-surface/80 text-slate-200 hover:border-accent/40';

            if (revealed) {
              if (isCorrect) {
                optStyle = 'border-mint/60 bg-mint/15 text-white';
              } else if (isSelected) {
                optStyle = 'border-rose-500/60 bg-rose-500/15 text-rose-200';
              }
            } else if (isSelected) {
              optStyle = 'border-accent bg-accent/15 text-white';
            }

            return (
              <button
                key={opt}
                type="button"
                onClick={() => {
                  setSelectedOption(opt);
                  setRevealed(true);
                }}
                className={`w-full rounded-2xl border p-3.5 text-left text-sm transition-colors ${optStyle}`}
              >
                {opt}
              </button>
            );
          })}
        </div>

        {!revealed ? (
          <button
            type="button"
            onClick={() => setRevealed(true)}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-2xl bg-white/10 py-3 text-sm font-semibold text-white hover:bg-white/15"
          >
            <RotateCcw className="h-4 w-4" />
            Show Answer
          </button>
        ) : (
          <div className="mt-5 space-y-4 border-t border-white/10 pt-4">
            <div className="rounded-2xl bg-surface/90 p-3.5 text-xs leading-relaxed text-slate-300">
              <span className="font-semibold text-mint">Explanation: </span>
              {current.explanation}
            </div>

            <div>
              <p className="mb-2 text-center text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Rate recall to schedule next review
              </p>
              <div className="grid grid-cols-4 gap-2">
                {RATINGS.map(({ rating, style }) => (
                  <button
                    key={rating}
                    type="button"
                    onClick={() => handleRate(rating)}
                    className={`flex flex-col items-center rounded-2xl border py-2.5 text-xs font-semibold ${style}`}
                  >
                    <span>{rating}</span>
                    <span className="mt-0.5 text-[10px] opacity-80">
                      {formatIntervalPreview(cardState, current.id, rating)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
