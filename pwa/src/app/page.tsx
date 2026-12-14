'use client';

import { useCallback, useEffect, useState } from 'react';
import { Cloud, CloudOff, RefreshCw, Sparkles } from 'lucide-react';
import { BottomNav, type TabId } from '@/components/BottomNav';
import { InstallPrompt } from '@/components/InstallPrompt';
import { LessonReaderModal } from '@/components/LessonReaderModal';
import { MediaTab } from '@/components/MediaTab';
import { PathTab } from '@/components/PathTab';
import { QuizTab } from '@/components/QuizTab';
import { TodayTab } from '@/components/TodayTab';
import {
  DEMO_CURRICULUM,
  DEMO_LESSONS,
  DEMO_MEDIA_TRACKS,
  DEMO_QUIZ_BANK,
  INITIAL_DEMO_STATE,
} from '@/lib/demoData';
import {
  fetchAllStudyData,
  getStoredAccessToken,
  locateStudyApp,
  requestGoogleAccessToken,
  saveStudyStateToDrive,
  type StudyAppHandles,
} from '@/lib/googleDrive';
import {
  cacheCurriculum,
  cacheLessons,
  cacheMediaTracks,
  cacheQuizBank,
  cacheStudyState,
  clearPendingStudyStateSync,
  getCachedCurriculum,
  getCachedLessons,
  getCachedMediaTracks,
  getCachedQuizBank,
  getCachedStudyState,
  getPendingStudyStateSync,
  queueStudyStateSync,
} from '@/lib/offlineStore';
import { getDueQuestions, scheduleSM2 } from '@/lib/srs';
import type { Curriculum, Lesson, MediaTrack, QuizQuestion, SRSRating, StudyState } from '@/lib/types';

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '';

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<TabId>('today');
  const [isDemoMode, setIsDemoMode] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [driveHandles, setDriveHandles] = useState<StudyAppHandles | null>(null);

  const [curriculum, setCurriculum] = useState<Curriculum>(DEMO_CURRICULUM);
  const [lessons, setLessons] = useState<Lesson[]>(DEMO_LESSONS);
  const [mediaTracks, setMediaTracks] = useState<MediaTrack[]>(DEMO_MEDIA_TRACKS);
  const [quizBank, setQuizBank] = useState<QuizQuestion[]>(DEMO_QUIZ_BANK);
  const [studyState, setStudyState] = useState<StudyState>(INITIAL_DEMO_STATE);
  const [openLesson, setOpenLesson] = useState<Lesson | null>(null);
  const [focusedQuizLesson, setFocusedQuizLesson] = useState<Lesson | null>(null);

  // Register offline service worker in production; clear stale SW caches in development
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
        navigator.serviceWorker.register(`${basePath}/sw.js`).catch(() => undefined);
      } else {
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((reg) => reg.unregister());
        });
      }
    }
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Hydrate offline cache if previously synced from Drive
  useEffect(() => {
    async function hydrateFromCache() {
      const [cCurr, cLessons, cTracks, cQuiz, cState] = await Promise.all([
        getCachedCurriculum(),
        getCachedLessons(),
        getCachedMediaTracks(),
        getCachedQuizBank(),
        getCachedStudyState(),
      ]);
      if (cCurr && cLessons.length > 0) {
        setIsDemoMode(false);
        setCurriculum(cCurr);
        setLessons(cLessons);
        setMediaTracks(cTracks);
        setQuizBank(cQuiz);
        if (cState) setStudyState(cState);
      }
    }
    hydrateFromCache();
  }, []);

  const persistStudyState = useCallback(
    async (nextState: StudyState) => {
      setStudyState(nextState);
      if (isDemoMode) return;

      await queueStudyStateSync(nextState);
      const token = accessToken ?? getStoredAccessToken();
      if (navigator.onLine && token && driveHandles) {
        try {
          await saveStudyStateToDrive(token, driveHandles, nextState);
          await clearPendingStudyStateSync();
        } catch {
          // Remains queued in IndexedDB for next online sync
        }
      }
    },
    [isDemoMode, accessToken, driveHandles]
  );

  // Flush queued state when back online
  useEffect(() => {
    if (!isOnline || isDemoMode || !driveHandles) return;
    const token = accessToken ?? getStoredAccessToken();
    if (!token) return;

    getPendingStudyStateSync().then(async (pending) => {
      if (!pending) return;
      try {
        await saveStudyStateToDrive(token, driveHandles, pending);
        await clearPendingStudyStateSync();
        setStatusMessage('Offline study progress synced to Google Drive.');
      } catch {
        // Retry on next reconnect
      }
    });
  }, [isOnline, isDemoMode, accessToken, driveHandles]);

  const connectAndSyncDrive = async () => {
    if (!GOOGLE_CLIENT_ID) {
      setStatusMessage('Set NEXT_PUBLIC_GOOGLE_CLIENT_ID to connect Google Drive. Demo Mode is active.');
      return;
    }

    setSyncing(true);
    setStatusMessage(null);
    try {
      const token = await requestGoogleAccessToken(GOOGLE_CLIENT_ID);
      setAccessToken(token);
      const handles = await locateStudyApp(token);
      setDriveHandles(handles);

      const data = await fetchAllStudyData(token, handles);
      const nextCurr = data.curriculum ?? DEMO_CURRICULUM;
      const nextState = data.studyState ?? {
        completed_lessons: [],
        streak_days: 0,
        last_study_date: null,
        daily_minutes: {},
        srs_cards: {},
        audio_positions: {},
      };

      setIsDemoMode(false);
      setCurriculum(nextCurr);
      setLessons(data.lessons);
      setMediaTracks(data.mediaTracks);
      setQuizBank(data.quizBank);
      setStudyState(nextState);

      await Promise.all([
        cacheCurriculum(nextCurr),
        cacheLessons(data.lessons),
        cacheMediaTracks(data.mediaTracks),
        cacheQuizBank(data.quizBank),
        cacheStudyState(nextState),
      ]);
      setStatusMessage(`Synced ${data.lessons.length} lessons from _StudyApp.`);
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'Google Drive sync failed.');
    } finally {
      setSyncing(false);
    }
  };

  const enableDemoMode = () => {
    setIsDemoMode(true);
    setCurriculum(DEMO_CURRICULUM);
    setLessons(DEMO_LESSONS);
    setMediaTracks(DEMO_MEDIA_TRACKS);
    setQuizBank(DEMO_QUIZ_BANK);
    setStudyState(INITIAL_DEMO_STATE);
    setStatusMessage('Demo Mode active.');
  };

  const logMinutes = (minutes: number) => {
    const today = new Date().toISOString().slice(0, 10);
    const prevDate = studyState.last_study_date;
    let streak = studyState.streak_days;

    if (prevDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = yesterday.toISOString().slice(0, 10);
      streak = prevDate === yKey ? streak + 1 : 1;
    }

    const nextState: StudyState = {
      ...studyState,
      streak_days: streak,
      last_study_date: today,
      daily_minutes: {
        ...studyState.daily_minutes,
        [today]: (studyState.daily_minutes[today] ?? 0) + minutes,
      },
    };
    persistStudyState(nextState);
  };

  const handleCompleteLesson = (lesson: Lesson) => {
    const today = new Date().toISOString().slice(0, 10);
    const completed = studyState.completed_lessons.includes(lesson.slug)
      ? studyState.completed_lessons
      : [...studyState.completed_lessons, lesson.slug];

    const prevDate = studyState.last_study_date;
    let streak = studyState.streak_days;
    if (prevDate !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      const yKey = yesterday.toISOString().slice(0, 10);
      streak = prevDate === yKey ? streak + 1 : 1;
    }

    const nextState: StudyState = {
      ...studyState,
      completed_lessons: completed,
      streak_days: streak,
      last_study_date: today,
      daily_minutes: {
        ...studyState.daily_minutes,
        [today]: (studyState.daily_minutes[today] ?? 0) + 5,
      },
    };
    persistStudyState(nextState);
  };

  const handleRateQuestion = (questionId: string, rating: SRSRating) => {
    const updatedCard = scheduleSM2(studyState.srs_cards[questionId], questionId, rating);
    const today = new Date().toISOString().slice(0, 10);

    const nextState: StudyState = {
      ...studyState,
      last_study_date: today,
      daily_minutes: {
        ...studyState.daily_minutes,
        [today]: (studyState.daily_minutes[today] ?? 0) + 1,
      },
      srs_cards: {
        ...studyState.srs_cards,
        [questionId]: updatedCard,
      },
    };
    persistStudyState(nextState);
  };

  const handleSaveAudioPosition = (slug: string, seconds: number) => {
    const nextState: StudyState = {
      ...studyState,
      audio_positions: {
        ...studyState.audio_positions,
        [slug]: Math.floor(seconds),
      },
    };
    persistStudyState(nextState);
  };

  const dueCount = getDueQuestions(quizBank, studyState).length;
  const nextUnreadLesson =
    lessons.find((l) => !studyState.completed_lessons.includes(l.slug)) ?? null;
  const openLessonQuizCount = openLesson
    ? quizBank.filter((q) => q.lesson_slug === openLesson.slug).length
    : 0;

  return (
    <div className="mx-auto min-h-screen max-w-lg bg-ink">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-ink/90 px-4 pb-3 pt-safe backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-bold tracking-tight text-white">AgentFlow Study</h1>
            <p className="flex items-center gap-1.5 text-[11px] text-slate-400">
              {isOnline ? (
                <Cloud className="h-3 w-3 text-mint" />
              ) : (
                <CloudOff className="h-3 w-3 text-amber" />
              )}
              <span>{isDemoMode ? 'Demo Mode' : isOnline ? 'Google Drive' : 'Offline Cache'}</span>
            </p>
          </div>

          <div className="flex items-center gap-2">
            {!isDemoMode && (
              <button
                type="button"
                onClick={enableDemoMode}
                className="rounded-xl border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
              >
                Demo
              </button>
            )}
            <button
              type="button"
              disabled={syncing}
              onClick={connectAndSyncDrive}
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent/15 px-3 py-1.5 text-xs font-semibold text-accent hover:bg-accent/25 disabled:opacity-50"
            >
              {syncing ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {isDemoMode ? 'Connect Drive' : 'Sync'}
            </button>
          </div>
        </div>

        {statusMessage && (
          <p className="mt-2 rounded-xl bg-white/5 px-3 py-1.5 text-[11px] text-slate-300">
            {statusMessage}
          </p>
        )}
      </header>

      <InstallPrompt />

      <main className="pt-2">
        {activeTab === 'today' && (
          <TodayTab
            studyState={studyState}
            lessons={lessons}
            quizBank={quizBank}
            dueQuizCount={dueCount}
            mediaCount={mediaTracks.length}
            onOpenLesson={setOpenLesson}
            onNavigate={setActiveTab}
          />
        )}
        {activeTab === 'media' && (
          <MediaTab
            tracks={mediaTracks}
            accessToken={accessToken}
            isDemoMode={isDemoMode}
            audioPositions={studyState.audio_positions}
            onSavePosition={handleSaveAudioPosition}
            onLogMinutes={logMinutes}
          />
        )}
        {activeTab === 'path' && (
          <PathTab
            curriculum={curriculum}
            lessons={lessons}
            completedLessons={studyState.completed_lessons}
            onOpenLesson={setOpenLesson}
          />
        )}
        {activeTab === 'quiz' && (
          <QuizTab
            questions={quizBank}
            studyState={studyState}
            focusedLesson={focusedQuizLesson}
            nextUnreadLesson={nextUnreadLesson}
            onClearFocusedLesson={() => setFocusedQuizLesson(null)}
            onOpenLesson={setOpenLesson}
            onRateQuestion={handleRateQuestion}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelect={setActiveTab} dueCount={dueCount} />

      <LessonReaderModal
        lesson={openLesson}
        allLessons={lessons}
        completedLessons={studyState.completed_lessons}
        linkedQuizCount={openLessonQuizCount}
        dueQuizCount={dueCount}
        isCompleted={
          openLesson ? studyState.completed_lessons.includes(openLesson.slug) : false
        }
        onClose={() => setOpenLesson(null)}
        onComplete={handleCompleteLesson}
        onSelectLesson={setOpenLesson}
        onStartLessonQuiz={(targetLesson) => {
          setFocusedQuizLesson(targetLesson);
          setOpenLesson(null);
          setActiveTab('quiz');
        }}
        onOpenAudio={() => {
          setOpenLesson(null);
          setActiveTab('media');
        }}
      />
    </div>
  );
}
