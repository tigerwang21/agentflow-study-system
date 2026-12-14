export type ModuleId = 'mod-1' | 'mod-2' | 'mod-3' | 'mod-4' | 'mod-5' | 'mod-6';

export interface CurriculumModule {
  id: ModuleId;
  title: string;
  description: string;
  order: number;
}

export interface Curriculum {
  title: string;
  modules: CurriculumModule[];
}

export interface ConceptChartItem {
  label: string;
  value: number;
  unit?: string;
  highlight?: boolean;
  note: string;
}

export interface ConceptChartSpec {
  title: string;
  subtitle?: string;
  metricLabel: string;
  maxValue?: number;
  items: ConceptChartItem[];
}

export interface WalkthroughStep {
  stage: string;
  actor: string;
  badge: string;
  detail: string;
  payload?: string;
  loadPct?: number;
}

export interface WalkthroughSpec {
  title: string;
  subtitle?: string;
  loadLabel?: string;
  steps: WalkthroughStep[];
}

export interface IntuitionSpec {
  analogy: string;
  howItWorks: string;
  failureMode: string;
}

export interface Lesson {
  slug: string;
  title: string;
  moduleId: ModuleId;
  relevanceScore: number;
  sourceFile: string;
  createdAt: string;
  audioFile: string | null;
  wikilinks: string[];
  bodyMarkdown: string;
  driveFileId?: string;
}

export interface MediaTrack {
  id: string;
  title: string;
  slug: string;
  moduleId: ModuleId;
  fileName: string;
  mimeType: 'audio/mpeg' | 'video/mp4' | 'audio/wav';
  driveFileId?: string;
  demoAudio?: boolean;
}

export interface QuizQuestion {
  id: string;
  module_id: ModuleId;
  lesson_slug: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export type SRSRating = 'Again' | 'Hard' | 'Good' | 'Easy';

export interface SRSCardState {
  questionId: string;
  intervalDays: number;
  easeFactor: number;
  repetitions: number;
  nextDue: string; // ISO date string
  lastReviewedAt?: string;
}

export interface StudyState {
  completed_lessons: string[];
  streak_days: number;
  last_study_date: string | null; // YYYY-MM-DD
  daily_minutes: Record<string, number>;
  srs_cards: Record<string, SRSCardState>;
  audio_positions: Record<string, number>;
}
