'use client';

import { useEffect, useState } from 'react';
import { Share, X } from 'lucide-react';

export function InstallPrompt() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const dismissed = localStorage.getItem('af_install_dismissed') === '1';
    if (!isStandalone && !dismissed) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  return (
    <div className="mx-4 mt-2 rounded-2xl border border-accent/30 bg-surface/95 p-3 text-xs text-slate-200 shadow-lg">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 rounded-lg bg-accent/15 p-1.5 text-accent">
            <Share className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-white">Install AgentFlow on iPhone</p>
            <p className="mt-0.5 text-slate-300">
              Tap the Safari Share button and choose <span className="font-medium text-white">Add to Home Screen</span> for offline study and full-screen mode.
            </p>
          </div>
        </div>
        <button
          type="button"
          aria-label="Dismiss install prompt"
          onClick={() => {
            localStorage.setItem('af_install_dismissed', '1');
            setVisible(false);
          }}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
