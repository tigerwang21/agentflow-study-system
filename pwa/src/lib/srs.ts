import type { QuizQuestion, SRSCardState, SRSRating, StudyState } from './types';

const RATING_QUALITY: Record<SRSRating, number> = {
  Again: 1,
  Hard: 3,
  Good: 4,
  Easy: 5,
};

export function createInitialCardState(questionId: string, now = new Date()): SRSCardState {
  return {
    questionId,
    intervalDays: 0,
    easeFactor: 2.5,
    repetitions: 0,
    nextDue: now.toISOString(),
  };
}

/**
 * SM-2 spaced repetition algorithm.
 * Returns an updated SRSCardState with new intervalDays, easeFactor, repetitions, and nextDue.
 */
export function scheduleSM2(
  prev: SRSCardState | undefined,
  questionId: string,
  rating: SRSRating,
  now = new Date()
): SRSCardState {
  const card = prev ?? createInitialCardState(questionId, now);
  const quality = RATING_QUALITY[rating];

  let repetitions = card.repetitions;
  let intervalDays = card.intervalDays;
  let easeFactor = card.easeFactor;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 0;
  } else {
    if (repetitions === 0) {
      intervalDays = rating === 'Hard' ? 1 : rating === 'Good' ? 2 : 4;
    } else if (repetitions === 1) {
      intervalDays = rating === 'Hard' ? 4 : rating === 'Good' ? 6 : 8;
    } else {
      const scaled = Math.round(intervalDays * easeFactor);
      if (rating === 'Hard') {
        intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      } else if (rating === 'Easy') {
        intervalDays = Math.max(scaled + 1, Math.round(scaled * 1.3));
      } else {
        intervalDays = Math.max(1, scaled);
      }
    }
    repetitions += 1;
  }

  easeFactor = Math.max(
    1.3,
    easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
  );

  const nextDueDate = new Date(now);
  if (intervalDays === 0) {
    // Review again in 10 minutes
    nextDueDate.setMinutes(nextDueDate.getMinutes() + 10);
  } else {
    nextDueDate.setDate(nextDueDate.getDate() + intervalDays);
  }

  return {
    questionId,
    intervalDays,
    easeFactor: Number(easeFactor.toFixed(2)),
    repetitions,
    nextDue: nextDueDate.toISOString(),
    lastReviewedAt: now.toISOString(),
  };
}

export function getDueQuestions(
  questions: QuizQuestion[],
  studyState: StudyState,
  now = new Date()
): QuizQuestion[] {
  const nowMs = now.getTime();
  return questions.filter((q) => {
    const card = studyState.srs_cards[q.id];
    if (!card) return true;
    return new Date(card.nextDue).getTime() <= nowMs;
  });
}

export function formatIntervalPreview(
  prev: SRSCardState | undefined,
  questionId: string,
  rating: SRSRating
): string {
  const next = scheduleSM2(prev, questionId, rating);
  if (next.intervalDays === 0) return '10m';
  if (next.intervalDays === 1) return '1d';
  return `${next.intervalDays}d`;
}
