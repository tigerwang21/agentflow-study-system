'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Brain,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Headphones,
  Lightbulb,
  Link2,
  X,
} from 'lucide-react';
import type {
  ConceptChartSpec,
  IntuitionSpec,
  Lesson,
  WalkthroughSpec,
} from '@/lib/types';
import { ConceptChart } from './ConceptChart';
import { InteractiveWalkthrough } from './InteractiveWalkthrough';
import { MermaidDiagram } from './MermaidDiagram';

interface LessonReaderModalProps {
  lesson: Lesson | null;
  allLessons?: Lesson[];
  completedLessons?: string[];
  linkedQuizCount?: number;
  dueQuizCount?: number;
  isCompleted: boolean;
  onClose: () => void;
  onComplete: (lesson: Lesson) => void;
  onSelectLesson?: (lesson: Lesson) => void;
  onStartLessonQuiz?: (lesson: Lesson) => void;
  onOpenAudio?: (lesson: Lesson) => void;
}

type ReaderFilter = 'all' | 'visuals' | 'simulator' | 'notes';

type ParsedBlock =
  | { kind: 'intuition'; spec: IntuitionSpec }
  | { kind: 'mermaid'; code: string }
  | { kind: 'chart'; spec: ConceptChartSpec }
  | { kind: 'walkthrough'; spec: WalkthroughSpec }
  | { kind: 'code'; lang: string; code: string }
  | { kind: 'markdown'; text: string };

function parseRichBlocks(markdown: string): ParsedBlock[] {
  const blocks: ParsedBlock[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(markdown)) !== null) {
    if (match.index > lastIndex) {
      const prose = markdown.slice(lastIndex, match.index).trim();
      if (prose) blocks.push({ kind: 'markdown', text: prose });
    }

    const lang = (match[1] || '').toLowerCase();
    const raw = match[2].trim();

    if (lang === 'mermaid') {
      blocks.push({ kind: 'mermaid', code: raw });
    } else if (lang === 'chart') {
      try {
        blocks.push({ kind: 'chart', spec: JSON.parse(raw) as ConceptChartSpec });
      } catch {
        blocks.push({ kind: 'code', lang, code: raw });
      }
    } else if (lang === 'walkthrough') {
      try {
        blocks.push({ kind: 'walkthrough', spec: JSON.parse(raw) as WalkthroughSpec });
      } catch {
        blocks.push({ kind: 'code', lang, code: raw });
      }
    } else if (lang === 'intuition') {
      try {
        blocks.push({ kind: 'intuition', spec: JSON.parse(raw) as IntuitionSpec });
      } catch {
        blocks.push({ kind: 'code', lang, code: raw });
      }
    } else {
      blocks.push({ kind: 'code', lang, code: raw });
    }

    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < markdown.length) {
    const trailing = markdown.slice(lastIndex).trim();
    if (trailing) blocks.push({ kind: 'markdown', text: trailing });
  }

  return blocks;
}

function IntuitionCard({ spec }: { spec: IntuitionSpec }) {
  return (
    <div className="my-4 space-y-2.5 rounded-2xl border border-accent/25 bg-gradient-to-br from-card to-surface p-4 shadow-lg">
      <div className="flex items-start gap-2.5">
        <div className="mt-0.5 rounded-lg bg-accent/15 p-1.5 text-accent">
          <Lightbulb className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-accent">
            Mental model
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-100">{spec.analogy}</p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-white/10 pt-2.5">
        <div className="mt-0.5 rounded-lg bg-mint/15 p-1.5 text-mint">
          <Compass className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-mint">
            Core mechanism
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-200">{spec.howItWorks}</p>
        </div>
      </div>

      <div className="flex items-start gap-2.5 border-t border-white/10 pt-2.5">
        <div className="mt-0.5 rounded-lg bg-rose-500/15 p-1.5 text-rose-300">
          <AlertTriangle className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-300">
            Production failure mode
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-200">{spec.failureMode}</p>
        </div>
      </div>
    </div>
  );
}

function renderInlineCode(text: string): React.ReactNode {
  const parts = text.split(/(`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={idx}
          className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-accent"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const boldParts = part.split(/(\*\*[^*]+\*\*)/g);
    return boldParts.map((bp, bIdx) => {
      if (bp.startsWith('**') && bp.endsWith('**')) {
        return (
          <strong key={`${idx}-${bIdx}`} className="font-semibold text-white">
            {bp.slice(2, -2)}
          </strong>
        );
      }
      return bp;
    });
  });
}

function MarkdownProse({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul
        key={`list-${keyPrefix}`}
        className="my-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate-200"
      >
        {listItems.map((item, idx) => (
          <li key={idx}>{renderInlineCode(item)}</li>
        ))}
      </ul>
    );
    listItems = [];
  };

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim();
    if (!line) {
      flushList(idx);
      return;
    }
    if (line.startsWith('- ') || line.startsWith('* ')) {
      listItems.push(line.slice(2));
      return;
    }
    flushList(idx);

    if (line.startsWith('# ')) {
      elements.push(
        <h1 key={idx} className="mt-2 mb-3 text-xl font-bold text-white">
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith('## ')) {
      elements.push(
        <h2 key={idx} className="mt-5 mb-2 text-base font-semibold text-accent">
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith('### ')) {
      elements.push(
        <h3 key={idx} className="mt-4 mb-1.5 text-sm font-semibold text-slate-100">
          {line.slice(4)}
        </h3>
      );
    } else {
      elements.push(
        <p key={idx} className="my-2.5 text-sm leading-relaxed text-slate-200">
          {renderInlineCode(line)}
        </p>
      );
    }
  });

  flushList(lines.length);
  return <div>{elements}</div>;
}

export function LessonReaderModal({
  lesson,
  allLessons = [],
  completedLessons = [],
  linkedQuizCount = 0,
  dueQuizCount = 0,
  isCompleted,
  onClose,
  onComplete,
  onSelectLesson,
  onStartLessonQuiz,
  onOpenAudio,
}: LessonReaderModalProps) {
  const [filter, setFilter] = useState<ReaderFilter>('all');
  const [justCompletedSlug, setJustCompletedSlug] = useState<string | null>(null);
  const scrollRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setFilter('all');
    setJustCompletedSlug(null);
    scrollRef.current?.scrollTo({ top: 0 });
  }, [lesson?.slug]);

  const blocks = useMemo(
    () => (lesson ? parseRichBlocks(lesson.bodyMarkdown) : []),
    [lesson]
  );

  if (!lesson) return null;

  const currentIdx = allLessons.findIndex((l) => l.slug === lesson.slug);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextSeqLesson =
    currentIdx >= 0 && currentIdx < allLessons.length - 1 ? allLessons[currentIdx + 1] : null;

  // Find next unread card (excluding current lesson)
  const completedSet = new Set(completedLessons);
  completedSet.add(lesson.slug);
  const nextUnreadLesson =
    allLessons.slice(Math.max(0, currentIdx + 1)).find((l) => !completedSet.has(l.slug)) ??
    allLessons.find((l) => !completedSet.has(l.slug)) ??
    null;

  const showNextStepPanel = justCompletedSlug === lesson.slug;

  const hasVisuals = blocks.some(
    (b) => b.kind === 'mermaid' || b.kind === 'chart' || b.kind === 'intuition'
  );
  const hasSimulator = blocks.some((b) => b.kind === 'walkthrough');

  const visibleBlocks = blocks.filter((b) => {
    if (filter === 'all') return true;
    if (filter === 'visuals') {
      return b.kind === 'intuition' || b.kind === 'mermaid' || b.kind === 'chart';
    }
    if (filter === 'simulator') {
      return b.kind === 'walkthrough' || b.kind === 'intuition';
    }
    return b.kind === 'markdown' || b.kind === 'code';
  });

  const findLinkedLesson = (wikilink: string): Lesson | undefined => {
    const needle = wikilink.toLowerCase();
    return allLessons.find(
      (candidate) =>
        candidate.slug !== lesson.slug &&
        (candidate.title.toLowerCase().includes(needle) ||
          candidate.wikilinks.some((w) => w.toLowerCase() === needle))
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink/98 backdrop-blur-md">
      <header className="border-b border-white/10 bg-surface px-4 pb-3 pt-safe">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0 pr-2">
            <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-accent">
              <span>{lesson.moduleId}</span>
              {allLessons.length > 1 && currentIdx >= 0 && (
                <>
                  <span>•</span>
                  <span>
                    Card {currentIdx + 1} of {allLessons.length}
                  </span>
                </>
              )}
              <span>•</span>
              <span>Relevance {lesson.relevanceScore}/5</span>
            </div>
            <p className="truncate text-sm font-semibold text-white">{lesson.title}</p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {onSelectLesson && allLessons.length > 1 && (
              <>
                <button
                  type="button"
                  disabled={!prevLesson}
                  aria-label="Previous concept card"
                  onClick={() => prevLesson && onSelectLesson(prevLesson)}
                  className="rounded-xl bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={!nextSeqLesson}
                  aria-label="Next concept card"
                  onClick={() => nextSeqLesson && onSelectLesson(nextSeqLesson)}
                  className="rounded-xl bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white disabled:opacity-30"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close reader"
              className="rounded-xl bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {(hasVisuals || hasSimulator) && (
          <div className="mt-2.5 grid grid-cols-4 gap-1.5 rounded-xl bg-ink/70 p-1">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'visuals', label: 'Diagrams' },
                { id: 'simulator', label: 'Simulate' },
                { id: 'notes', label: 'Notes' },
              ] as { id: ReaderFilter; label: string }[]
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-lg py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab.id
                    ? 'bg-accent text-ink'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}
      </header>

      <main ref={scrollRef} className="mx-auto w-full max-w-lg flex-1 overflow-y-auto px-5 py-4">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs text-slate-400">
          <span className="rounded-full border border-white/10 bg-card px-2.5 py-1">
            Source: {lesson.sourceFile}
          </span>
          {lesson.audioFile && onOpenAudio && (
            <button
              type="button"
              onClick={() => onOpenAudio(lesson)}
              className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 font-medium text-accent"
            >
              <Headphones className="h-3.5 w-3.5" />
              Listen
            </button>
          )}
          {linkedQuizCount > 0 && onStartLessonQuiz && (
            <button
              type="button"
              onClick={() => onStartLessonQuiz(lesson)}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber/15 px-3 py-1 font-medium text-amber"
            >
              <Brain className="h-3.5 w-3.5" />
              Quiz ({linkedQuizCount})
            </button>
          )}
        </div>

        {visibleBlocks.map((block, idx) => {
          switch (block.kind) {
            case 'intuition':
              return <IntuitionCard key={idx} spec={block.spec} />;
            case 'mermaid':
              return <MermaidDiagram key={idx} code={block.code} />;
            case 'chart':
              return <ConceptChart key={idx} spec={block.spec} />;
            case 'walkthrough':
              return <InteractiveWalkthrough key={idx} spec={block.spec} />;
            case 'code':
              return (
                <pre
                  key={idx}
                  className="my-3 overflow-x-auto rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-xs text-slate-200"
                >
                  <code>{block.code}</code>
                </pre>
              );
            case 'markdown':
              return <MarkdownProse key={idx} markdown={block.text} />;
          }
        })}

        {lesson.wikilinks.length > 0 && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-card p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-accent" />
              Connected concepts
            </div>
            <div className="flex flex-wrap gap-2">
              {lesson.wikilinks.map((link) => {
                const target = findLinkedLesson(link);
                if (target && onSelectLesson) {
                  return (
                    <button
                      key={link}
                      type="button"
                      onClick={() => onSelectLesson(target)}
                      className="rounded-lg border border-mint/40 bg-mint/15 px-2.5 py-1 text-xs font-semibold text-mint hover:bg-mint/25"
                    >
                      [[{link}]] →
                    </button>
                  );
                }
                return (
                  <span
                    key={link}
                    className="rounded-lg border border-accent/25 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
                  >
                    [[{link}]]
                  </span>
                );
              })}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 bg-surface px-4 pt-3 pb-safe">
        <div className="mx-auto max-w-lg">
          {showNextStepPanel ? (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-semibold text-mint">
                  <CheckCircle2 className="h-4 w-4" />
                  Card completed (+5 min logged) — choose next step
                </span>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-slate-400 hover:text-white"
                >
                  Done
                </button>
              </div>

              <div className="grid gap-2">
                {linkedQuizCount > 0 && onStartLessonQuiz && (
                  <button
                    type="button"
                    onClick={() => onStartLessonQuiz(lesson)}
                    className="flex w-full items-center justify-between rounded-2xl bg-amber px-4 py-3 text-left text-xs font-bold text-ink hover:bg-amber/90"
                  >
                    <span className="flex items-center gap-2">
                      <Brain className="h-4 w-4" />
                      Test recall on this card ({linkedQuizCount} quiz questions)
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                )}

                {nextUnreadLesson && onSelectLesson ? (
                  <button
                    type="button"
                    onClick={() => onSelectLesson(nextUnreadLesson)}
                    className="flex w-full items-center justify-between rounded-2xl bg-accent px-4 py-3 text-left text-xs font-bold text-ink hover:bg-sky-300"
                  >
                    <span className="truncate pr-2">
                      Next card ({nextUnreadLesson.moduleId}): {nextUnreadLesson.title}
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                ) : dueQuizCount > 0 && onStartLessonQuiz ? (
                  <button
                    type="button"
                    onClick={() => onStartLessonQuiz(lesson)}
                    className="flex w-full items-center justify-between rounded-2xl bg-accent px-4 py-3 text-left text-xs font-bold text-ink hover:bg-sky-300"
                  >
                    <span>Review {dueQuizCount} due spaced-repetition cards</span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onClose}
                    className="flex w-full items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 py-2.5 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    All current cards completed — Back to Today
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  onComplete(lesson);
                  setJustCompletedSlug(lesson.slug);
                }}
                className={`flex flex-1 items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition-colors ${
                  isCompleted
                    ? 'border border-mint/40 bg-mint/20 text-mint'
                    : 'bg-accent text-ink hover:bg-sky-300'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCompleted ? 'Completed — Next Step' : 'Mark Complete (+5 min)'}
              </button>

              {nextUnreadLesson && onSelectLesson && (
                <button
                  type="button"
                  onClick={() => onSelectLesson(nextUnreadLesson)}
                  className="inline-flex items-center gap-1 rounded-2xl border border-white/15 bg-white/5 px-3.5 py-3.5 text-xs font-semibold text-slate-200 hover:bg-white/10"
                >
                  <span>Next</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
