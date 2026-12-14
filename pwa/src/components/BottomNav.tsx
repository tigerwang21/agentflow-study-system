'use client';

import { Brain, Compass, Headphones, Sparkles } from 'lucide-react';

export type TabId = 'today' | 'media' | 'path' | 'quiz';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  dueCount: number;
}

const TABS: { id: TabId; label: string; icon: typeof Sparkles }[] = [
  { id: 'today', label: 'Today', icon: Sparkles },
  { id: 'media', label: 'Media', icon: Headphones },
  { id: 'path', label: 'Path', icon: Compass },
  { id: 'quiz', label: 'Quiz', icon: Brain },
];

export function BottomNav({ activeTab, onSelect, dueCount }: BottomNavProps) {
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 border-t border-white/10 bg-surface/95 backdrop-blur-md pb-safe">
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pt-2">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              className={`relative flex flex-col items-center gap-1 rounded-xl py-1.5 text-xs font-medium transition-colors ${
                isActive ? 'text-accent' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span>{label}</span>
              {id === 'quiz' && dueCount > 0 && (
                <span className="absolute right-5 top-1 flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-amber px-1 text-[10px] font-bold text-ink">
                  {dueCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
