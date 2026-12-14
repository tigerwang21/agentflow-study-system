'use client';

import { useEffect, useId, useState } from 'react';
import { GitBranch, Maximize2, Minimize2 } from 'lucide-react';

interface MermaidDiagramProps {
  code: string;
  title?: string;
}

function sanitiseMermaid(raw: string): string {
  // Auto-quote unquoted square-bracket labels containing parentheses so Mermaid never chokes
  return raw
    .trim()
    .replace(/\[([^\]"\n]*\([^\]"\n]*\)[^\]"\n]*)\]/g, '["$1"]');
}

export function MermaidDiagram({ code, title = 'Architecture & flow diagram' }: MermaidDiagramProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [svg, setSvg] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function render() {
      try {
        const mermaid = (await import('mermaid')).default;
        mermaid.initialize({
          startOnLoad: false,
          theme: 'base',
          securityLevel: 'strict',
          fontFamily: 'ui-sans-serif, system-ui, -apple-system, sans-serif',
          themeVariables: {
            darkMode: true,
            background: '#12192E',
            primaryColor: '#18223D',
            primaryTextColor: '#F1F5F9',
            primaryBorderColor: '#38BDF8',
            lineColor: '#64748B',
            secondaryColor: '#0F292E',
            tertiaryColor: '#1E293B',
            actorBkg: '#18223D',
            actorBorder: '#38BDF8',
            actorTextColor: '#F1F5F9',
            signalColor: '#38BDF8',
            signalTextColor: '#E2E8F0',
            noteBkgColor: '#1E293B',
            noteTextColor: '#FBBF24',
            noteBorderColor: '#FBBF24',
          },
        });

        const clean = sanitiseMermaid(code);
        const { svg: renderedSvg } = await mermaid.render(`mmd-${reactId}`, clean);
        if (!cancelled) {
          setSvg(renderedSvg);
          setFailed(false);
        }
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    }

    render();
    return () => {
      cancelled = true;
    };
  }, [code, reactId]);

  return (
    <div className="my-4 rounded-2xl border border-accent/25 bg-surface/95 p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent">
          <GitBranch className="h-3.5 w-3.5" />
          <span>{title}</span>
        </div>
        {svg && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? 'Fit diagram to card' : 'Zoom diagram'}
            className="inline-flex items-center gap-1 rounded-lg bg-white/5 px-2 py-1 text-[11px] text-slate-300 hover:bg-white/10"
          >
            {expanded ? <Minimize2 className="h-3 w-3" /> : <Maximize2 className="h-3 w-3" />}
            <span>{expanded ? 'Fit' : 'Zoom'}</span>
          </button>
        )}
      </div>

      {svg ? (
        <div
          className={`overflow-x-auto rounded-xl bg-ink/80 p-3 ${
            expanded ? '[&_svg]:min-w-[560px]' : '[&_svg]:mx-auto [&_svg]:h-auto [&_svg]:max-w-full'
          }`}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : failed ? (
        <pre className="overflow-x-auto rounded-xl bg-ink/80 p-3 font-mono text-xs text-slate-300">
          {code}
        </pre>
      ) : (
        <div className="flex h-32 items-center justify-center rounded-xl bg-ink/60 text-xs text-slate-400">
          Rendering diagram...
        </div>
      )}
    </div>
  );
}
