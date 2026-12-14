import { get, set, del } from 'idb-keyval';
import type { Curriculum, Lesson, MediaTrack, QuizQuestion, StudyState } from './types';

const KEYS = {
  CURRICULUM: 'af_curriculum',
  LESSONS: 'af_lessons',
  QUIZ_BANK: 'af_quiz_bank',
  MEDIA_TRACKS: 'af_media_tracks',
  STUDY_STATE: 'af_study_state',
  PENDING_STATE_SYNC: 'af_pending_state_sync',
  MEDIA_BLOB_PREFIX: 'af_media_blob_',
};

export async function cacheCurriculum(curriculum: Curriculum): Promise<void> {
  await set(KEYS.CURRICULUM, curriculum);
}

export async function getCachedCurriculum(): Promise<Curriculum | undefined> {
  return get<Curriculum>(KEYS.CURRICULUM);
}

export async function cacheLessons(lessons: Lesson[]): Promise<void> {
  await set(KEYS.LESSONS, lessons);
}

export async function getCachedLessons(): Promise<Lesson[]> {
  return (await get<Lesson[]>(KEYS.LESSONS)) ?? [];
}

export async function cacheQuizBank(questions: QuizQuestion[]): Promise<void> {
  await set(KEYS.QUIZ_BANK, questions);
}

export async function getCachedQuizBank(): Promise<QuizQuestion[]> {
  return (await get<QuizQuestion[]>(KEYS.QUIZ_BANK)) ?? [];
}

export async function cacheMediaTracks(tracks: MediaTrack[]): Promise<void> {
  await set(KEYS.MEDIA_TRACKS, tracks);
}

export async function getCachedMediaTracks(): Promise<MediaTrack[]> {
  return (await get<MediaTrack[]>(KEYS.MEDIA_TRACKS)) ?? [];
}

export async function cacheStudyState(state: StudyState): Promise<void> {
  await set(KEYS.STUDY_STATE, state);
}

export async function getCachedStudyState(): Promise<StudyState | undefined> {
  return get<StudyState>(KEYS.STUDY_STATE);
}

export async function queueStudyStateSync(state: StudyState): Promise<void> {
  await set(KEYS.STUDY_STATE, state);
  await set(KEYS.PENDING_STATE_SYNC, state);
}

export async function getPendingStudyStateSync(): Promise<StudyState | undefined> {
  return get<StudyState>(KEYS.PENDING_STATE_SYNC);
}

export async function clearPendingStudyStateSync(): Promise<void> {
  await del(KEYS.PENDING_STATE_SYNC);
}

export async function cacheMediaBlob(fileId: string, blob: Blob): Promise<void> {
  await set(`${KEYS.MEDIA_BLOB_PREFIX}${fileId}`, blob);
}

export async function getCachedMediaBlob(fileId: string): Promise<Blob | undefined> {
  return get<Blob>(`${KEYS.MEDIA_BLOB_PREFIX}${fileId}`);
}
