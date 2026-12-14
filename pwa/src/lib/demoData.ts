import type { Curriculum, Lesson, MediaTrack, QuizQuestion, StudyState } from './types';

export const DEMO_CURRICULUM: Curriculum = {
  title: 'Agent Development',
  modules: [
    {
      id: 'mod-1',
      title: 'Foundations & Agent Loops',
      description: 'Core reasoning-acting loops, ReAct, state machines, and termination criteria.',
      order: 1,
    },
    {
      id: 'mod-2',
      title: 'Tool Use & Function Calling',
      description: 'Schema design, tool routing, sandboxing, retries, and structured outputs.',
      order: 2,
    },
    {
      id: 'mod-3',
      title: 'Memory, Context & RAG',
      description: 'Short-term context windows, episodic memory, semantic retrieval, and compaction.',
      order: 3,
    },
    {
      id: 'mod-4',
      title: 'Multi-Agent Orchestration',
      description: 'Subagents, supervisor hierarchies, message passing, handoffs, and shared state.',
      order: 4,
    },
    {
      id: 'mod-5',
      title: 'Evaluation, Safety & Guardrails',
      description: 'Trajectory evals, deterministic checks, human-in-the-loop gates, and permissions.',
      order: 5,
    },
    {
      id: 'mod-6',
      title: 'Production Operations & UX',
      description: 'Streaming, latency budgets, cost control, observability, and resilient deployment.',
      order: 6,
    },
  ],
};

export const DEMO_LESSONS: Lesson[] = [
  {
    slug: 'mod-1-react-termination-budgets',
    title: 'ReAct Loops & Termination Budgets',
    moduleId: 'mod-1',
    relevanceScore: 5,
    sourceFile: 'react-patterns.md',
    createdAt: '2026-12-10T08:00:00Z',
    audioFile: 'mod-1-react-termination-budgets.mp3',
    wikilinks: ['ReAct Loop', 'Step Budget', 'State Machine'],
    bodyMarkdown: `# ReAct Loops & Termination Budgets

An agent differs from a single-shot prompt because it executes a **bounded loop** of observation, reasoning, and action. Without explicit termination rules, an agent encountering an ambiguous error can spin indefinitely, burning tokens and wall-clock time.

Production agent loops enforce three complementary boundaries: a maximum step count, a cumulative token or cost ceiling, and a loop-detection heuristic that spots repeated identical tool calls.

## Key takeaways

- Pair every ReAct loop with a hard \`max_steps\` guard and a graceful summary fallback when exhausted.
- Separate transient tool errors (eligible for exponential backoff) from terminal schema or permission errors.
- Log each turn as an immutable state transition so trajectories can be replayed deterministically.`,
  },
  {
    slug: 'mod-2-structured-tool-contracts',
    title: 'Designing Narrow Tool Contracts',
    moduleId: 'mod-2',
    relevanceScore: 5,
    sourceFile: 'tool-design.pdf',
    createdAt: '2026-12-11T08:30:00Z',
    audioFile: null,
    wikilinks: ['Function Calling', 'JSON Schema', 'Idempotency'],
    bodyMarkdown: `# Designing Narrow Tool Contracts

Models select tools more reliably when each tool has a single clear responsibility, descriptive parameter names, and constrained enums rather than catch-all option bags.

Tool outputs should return compact, structured summaries rather than raw megabyte payloads that crowd out the context window.

## Key takeaways

- Prefer explicit typed fields and \`enum\` constraints over free-form string flags.
- Return actionable error messages to the model so it can self-correct on the next turn.
- Mark mutating tools as idempotent or gate them behind an explicit confirmation step.`,
  },
  {
    slug: 'mod-3-context-compaction',
    title: 'Context Compaction & Episodic Memory',
    moduleId: 'mod-3',
    relevanceScore: 4,
    sourceFile: 'memory-architecture.md',
    createdAt: '2026-12-12T09:15:00Z',
    audioFile: null,
    wikilinks: ['Context Window', 'Compaction', 'Episodic Memory'],
    bodyMarkdown: `# Context Compaction & Episodic Memory

Long-horizon agents accumulate tool outputs, intermediate plans, and file snippets that eventually degrade attention and hit context limits.

Effective systems distinguish working memory (the active prompt) from durable memory (external files or vector stores) and compact older turns into concise state checkpoints.

## Key takeaways

- Compact verbose tool outputs immediately after extracting the needed facts.
- Store durable decisions in structured artefacts rather than relying on conversation history.
- Retrieve episodic memories selectively by task relevance rather than injecting everything.`,
  },
  {
    slug: 'mod-4-supervisor-handoffs',
    title: 'Supervisor Hierarchies & Clean Handoffs',
    moduleId: 'mod-4',
    relevanceScore: 5,
    sourceFile: 'multi-agent-patterns.md',
    createdAt: '2026-12-13T07:45:00Z',
    audioFile: null,
    wikilinks: ['Supervisor Pattern', 'Subagents', 'Context Isolation'],
    bodyMarkdown: `# Supervisor Hierarchies & Clean Handoffs

Delegating subtasks to specialised subagents keeps each worker's context focused and prevents unrelated tool schemas from competing for attention.

A clean handoff specifies the exact objective, allowed scope, and expected output format, whilst keeping the coordinator responsible for synthesis and user communication.

## Key takeaways

- Use subagents to isolate noisy exploration or parallelisable verification work.
- Pass concise briefs rather than dumping the entire parent transcript unless full history is needed.
- Verify subagent claims against artefacts or tool outputs before reporting completion.`,
  },
];

export const DEMO_MEDIA_TRACKS: MediaTrack[] = [
  {
    id: 'demo-track-1',
    title: 'ReAct Loops & Termination Budgets (Audio Brief)',
    slug: 'mod-1-react-termination-budgets',
    moduleId: 'mod-1',
    fileName: 'mod-1-react-termination-budgets.wav',
    mimeType: 'audio/wav',
    demoAudio: true,
  },
];

export const DEMO_QUIZ_BANK: QuizQuestion[] = [
  {
    id: 'demo-q1',
    module_id: 'mod-1',
    lesson_slug: 'mod-1-react-termination-budgets',
    question: 'Why should every production ReAct loop enforce a hard max_steps ceiling?',
    options: [
      'To prevent infinite retry loops and runaway token spend on ambiguous failures',
      'Because Gemini models cannot process more than three turns',
      'To disable tool calling after the first response',
      'To bypass structured JSON validation',
    ],
    answer: 'To prevent infinite retry loops and runaway token spend on ambiguous failures',
    explanation:
      'Without a step and cost ceiling, repeated transient or ambiguous tool errors can cause an agent to spin indefinitely.',
  },
  {
    id: 'demo-q2',
    module_id: 'mod-2',
    lesson_slug: 'mod-2-structured-tool-contracts',
    question: 'What is the main advantage of returning compact summaries from tools instead of raw dumps?',
    options: [
      'It preserves context window capacity and keeps model attention focused',
      'It eliminates the need for JSON schemas',
      'It allows tools to bypass authentication checks',
      'It forces the model to hallucinate missing fields',
    ],
    answer: 'It preserves context window capacity and keeps model attention focused',
    explanation:
      'Oversized raw tool payloads crowd out instructions and earlier state, degrading reasoning accuracy.',
  },
  {
    id: 'demo-q3',
    module_id: 'mod-3',
    lesson_slug: 'mod-3-context-compaction',
    question: 'When should verbose tool outputs be compacted in a long-horizon agent?',
    options: [
      'Immediately after extracting the needed facts into working state',
      'Only after the user closes the browser tab',
      'Never, because raw logs are always cheaper than summaries',
      'Before the tool is even executed',
    ],
    answer: 'Immediately after extracting the needed facts into working state',
    explanation:
      'Compacting verbose outputs early keeps the active context lean whilst preserving key decisions.',
  },
  {
    id: 'demo-q4',
    module_id: 'mod-4',
    lesson_slug: 'mod-4-supervisor-handoffs',
    question: 'Why do supervisor hierarchies delegate exploration to isolated subagents?',
    options: [
      'To keep each worker context focused and prevent unrelated tool schemas from competing',
      'To avoid writing any system prompts',
      'To double the latency of every single-step query',
      'To remove the need for verification',
    ],
    answer: 'To keep each worker context focused and prevent unrelated tool schemas from competing',
    explanation:
      'Context isolation lets subagents explore deeply without polluting the coordinator’s working memory.',
  },
  {
    id: 'demo-q5',
    module_id: 'mod-5',
    lesson_slug: 'mod-1-react-termination-budgets',
    question: 'What distinguishes a trajectory evaluation from a single-turn output check?',
    options: [
      'Trajectory evals inspect the full sequence of tool calls, intermediate states, and final outcome',
      'Trajectory evals only check spelling in the final sentence',
      'Trajectory evals skip deterministic assertions entirely',
      'Trajectory evals run only on static HTML',
    ],
    answer: 'Trajectory evals inspect the full sequence of tool calls, intermediate states, and final outcome',
    explanation:
      'An agent can reach a plausible final string whilst taking unsafe or wasteful intermediate steps, so the full trajectory matters.',
  },
];

export const INITIAL_DEMO_STATE: StudyState = {
  completed_lessons: ['mod-1-react-termination-budgets'],
  streak_days: 4,
  last_study_date: new Date().toISOString().slice(0, 10),
  daily_minutes: {
    [new Date().toISOString().slice(0, 10)]: 8,
  },
  srs_cards: {},
  audio_positions: {},
};

/**
 * Generates a short, gentle 12-second ambient chime WAV Blob in-browser
 * so Demo Mode's Media tab plays real audio with seek, speed, and Media Session controls.
 */
export function createDemoAudioBlobUrl(): string {
  const sampleRate = 22050;
  const durationSec = 12;
  const numSamples = sampleRate * durationSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeString = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeString(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeString(8, 'WAVE');
  writeString(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeString(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const freqs = [261.63, 329.63, 392.0, 523.25];
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const noteIdx = Math.floor(t / 3) % freqs.length;
    const localT = t % 3;
    const env = Math.min(1, localT * 4) * Math.exp(-localT * 0.9);
    const sample = Math.sin(2 * Math.PI * freqs[noteIdx] * t) * 0.22 * env;
    view.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sample)) * 0x7fff, true);
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}
