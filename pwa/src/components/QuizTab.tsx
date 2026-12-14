'use client';

import { useState } from 'react';
import { CheckCircle2, RotateCcw } from 'lucide-react';
import { formatIntervalPreview, getDueQuestions } from '@/lib/srs';
import type { QuizQuestion, SRSRating, StudyState } from '@/lib/types';

interface QuizTabProps {
  questions: QuizQuestion[];
  studyState: StudyState;
  onRateQuestion: (questionId: string, rating: SRSRating) => void;
}

const RATINGS: { rating: SRSRating; style: string }[] = [
  { rating: 'Again', style: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  { rating: 'Hard', style: 'bg-amber/20 text-amber border-amber/40' },
  { rating: 'Good', style: 'bg-accent/20 text-accent border-accent/40' },
  { rating: 'Easy', style: 'bg-mint/20 text-mint border-mint/40' },
];

export function QuizTab({ questions, studyState, onRateQuestion }: QuizTabProps) {
  const dueQuestions = getDueQuestions(questions, studyState);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);

  const current = dueQuestions[0] ?? null;

  const handleRate = (rating: SRSRating) => {
    if (!current) return;
    onRateQuestion(current.id, rating);
    setSelectedOption(null);
    setRevealed(false);
  };

  if (!current) {
    return (
      <div className="px-4 pb-28 pt-6">
        <div className="rounded-3xl border border-mint/30 bg-card p-6 text-center">
          <CheckCircle2 className="mx-auto h-10 w-10 text-mint" />
          <h2 className="mt-3 text-lg font-bold text-white">All caught up</h2>
          <p className="mt-1 text-xs text-slate-300">
            You have reviewed every due card in your spaced-repetition queue ({questions.length} total cards).
          </p>
        </div>
      </div>
    );
  }

  const cardState = studyState.srs_cards[current.id];

  return (
    <div className="space-y-4 px-4 pb-28 pt-2">
      <div className="flex items-center justify-between px-1 text-xs text-slate-400">
        <span>{dueQuestions.length} due now</span>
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
