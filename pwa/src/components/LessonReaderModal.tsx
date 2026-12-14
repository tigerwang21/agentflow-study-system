'use client';

import { CheckCircle2, Headphones, Link2, X } from 'lucide-react';
import type { Lesson } from '@/lib/types';

interface LessonReaderModalProps {
  lesson: Lesson | null;
  isCompleted: boolean;
  onClose: () => void;
  onComplete: (lesson: Lesson) => void;
  onOpenAudio?: (lesson: Lesson) => void;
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

function MarkdownContent({ markdown }: { markdown: string }) {
  const lines = markdown.split('\n');
  const elements: React.ReactNode[] = [];
  let listItems: string[] = [];

  const flushList = (keyPrefix: number) => {
    if (listItems.length === 0) return;
    elements.push(
      <ul key={`list-${keyPrefix}`} className="my-3 space-y-2 pl-5 text-sm leading-relaxed text-slate-200 list-disc">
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
  isCompleted,
  onClose,
  onComplete,
  onOpenAudio,
}: LessonReaderModalProps) {
  if (!lesson) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-ink/98 backdrop-blur-md">
      <header className="flex items-center justify-between border-b border-white/10 bg-surface px-4 pb-3 pt-safe">
        <div className="min-w-0 pr-3">
          <div className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-accent">
            <span>{lesson.moduleId}</span>
            <span>•</span>
            <span>Relevance {lesson.relevanceScore}/5</span>
          </div>
          <p className="truncate text-sm font-semibold text-white">{lesson.title}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close reader"
          className="rounded-xl bg-white/5 p-2 text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>
      </header>

      <main className="mx-auto w-full max-w-lg flex-1 overflow-y-auto px-5 py-4">
        <div className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-400">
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
        </div>

        <MarkdownContent markdown={lesson.bodyMarkdown} />

        {lesson.wikilinks.length > 0 && (
          <div className="mt-6 rounded-2xl border border-white/10 bg-card p-4">
            <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-300">
              <Link2 className="h-3.5 w-3.5 text-accent" />
              Obsidian Wikilinks
            </div>
            <div className="flex flex-wrap gap-2">
              {lesson.wikilinks.map((link) => (
                <span
                  key={link}
                  className="rounded-lg border border-accent/25 bg-accent/10 px-2.5 py-1 text-xs font-medium text-accent"
                >
                  [[{link}]]
                </span>
              ))}
            </div>
          </div>
        )}
      </main>

      <footer className="border-t border-white/10 bg-surface px-4 pt-3 pb-safe">
        <div className="mx-auto max-w-lg">
          <button
            type="button"
            onClick={() => onComplete(lesson)}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 text-sm font-semibold transition-colors ${
              isCompleted
                ? 'bg-mint/20 text-mint border border-mint/40'
                : 'bg-accent text-ink hover:bg-sky-300'
            }`}
          >
            <CheckCircle2 className="h-4 w-4" />
            {isCompleted ? 'Completed (Log +5 min)' : 'Mark Complete (+5 min)'}
          </button>
        </div>
      </footer>
    </div>
  );
}
