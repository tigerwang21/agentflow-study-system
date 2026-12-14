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
    wikilinks: ['ReAct Loop', 'Function Calling', 'Context Window'],
    bodyMarkdown: `# ReAct Loops & Termination Budgets

\`\`\`intuition
{
  "analogy": "Think of a thermostat with a circuit breaker: the agent keeps sampling temperature and adjusting output until the target is met, whilst the breaker cuts power if a stuck relay loops endlessly.",
  "howItWorks": "Each iteration runs Reason -> Act -> Observe against an explicit step counter, token ceiling, and duplicate-action detector before allowing another turn.",
  "failureMode": "An ambiguous 500 or empty search result causes the model to retry the exact same tool call 40 times, exhausting quota and hanging the user session."
}
\`\`\`

An agent differs from a single-shot prompt because it executes a **bounded loop** of observation, reasoning, and action. Without explicit termination rules, an agent encountering an ambiguous error can spin indefinitely.

\`\`\`mermaid
flowchart TD
  U["User Goal"] --> G{"Budget & Loop Guard"}
  G -->|"Within budget"| R["Reason (Plan next step)"]
  G -->|"Ceiling hit"| F["Graceful Fallback Summary"]
  R --> D{"Task solved?"}
  D -->|"Yes"| A["Final Answer"]
  D -->|"Need tool"| T["Execute Tool"]
  T --> O["Observe Structured Output"]
  O --> G
\`\`\`

Production agent loops enforce complementary boundaries: a maximum step count, a cumulative token or cost ceiling, and a loop-detection hash that spots repeated identical tool calls.

\`\`\`chart
{
  "title": "P99 Token Spend per Task by Loop Guardrail",
  "subtitle": "Simulated across 500 production tasks including 8% flaky tool calls",
  "metricLabel": "Tail cost comparison",
  "maxValue": 140,
  "items": [
    {
      "label": "Unbounded ReAct loop",
      "value": 128,
      "unit": "k tok",
      "note": "Flaky tools trigger runaway retry spirals that dominate tail cost and latency."
    },
    {
      "label": "max_steps=12 ceiling only",
      "value": 46,
      "unit": "k tok",
      "note": "Caps worst-case spend, though the agent still wastes up to 12 turns repeating identical calls."
    },
    {
      "label": "max_steps=12 + duplicate-call breaker",
      "value": 19,
      "unit": "k tok",
      "highlight": true,
      "note": "Halts repeated identical tool invocations after 2 attempts and pivots or summarises cleanly."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Step through a guarded ReAct loop handling a tool failure",
  "loadLabel": "Step budget consumed (max 6)",
  "steps": [
    {
      "stage": "Turn 1 — Plan & first tool call",
      "actor": "Planner",
      "badge": "step 1/6",
      "detail": "The model inspects the user question and emits a typed search_docs call.",
      "payload": "{\\"tool\\": \\"search_docs\\", \\"args\\": {\\"query\\": \\"rate limit policy\\"}}",
      "loadPct": 17
    },
    {
      "stage": "Turn 2 — Transient upstream timeout",
      "actor": "Tool Runner",
      "badge": "HTTP 503",
      "detail": "The tool wrapper catches the 503 timeout and returns a structured retryable error instead of crashing.",
      "payload": "{\\"ok\\": false, \\"retryable\\": true, \\"error\\": \\"Upstream timeout after 3000ms\\"}",
      "loadPct": 33
    },
    {
      "stage": "Turn 3 — Duplicate-call detector arms",
      "actor": "Loop Guard",
      "badge": "hash match #2",
      "detail": "The agent retries once after backoff. The guard hashes (tool + canonical args) and marks attempt 2 of 2.",
      "payload": "call_hash=9f31c2 (attempt 2/2 allowed)",
      "loadPct": 50
    },
    {
      "stage": "Turn 4 — Breaker trips & pivots strategy",
      "actor": "Loop Guard",
      "badge": "circuit open",
      "detail": "When attempt 2 also times out, the guard blocks a third identical call and instructs the model to use cached fallback docs.",
      "payload": "{\\"guard\\": \\"DUPLICATE_BLOCKED\\", \\"hint\\": \\"Use read_cached_policy instead\\"}",
      "loadPct": 67
    },
    {
      "stage": "Turn 5 — Clean synthesis within budget",
      "actor": "Planner",
      "badge": "solved",
      "detail": "The agent reads the cached policy and delivers a grounded answer with provenance note, saving remaining budget.",
      "loadPct": 83
    }
  ]
}
\`\`\`

## Key takeaways

- Pair every ReAct loop with a hard \`max_steps\` guard and a graceful summary fallback when exhausted.
- Separate transient tool errors (eligible for bounded backoff) from terminal schema or permission errors.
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
    wikilinks: ['Function Calling', 'JSON Schema', 'Compaction'],
    bodyMarkdown: `# Designing Narrow Tool Contracts

\`\`\`intuition
{
  "analogy": "A socket wrench set beats an adjustable spanner in the dark: narrow, typed sockets physically prevent rounding off the bolt.",
  "howItWorks": "Constrain every tool parameter with explicit JSON Schema types, enums, and compact response envelopes so the model rarely guesses flags or drowns in megabyte dumps.",
  "failureMode": "A catch-all run_query(sql_or_command: string) tool invites malformed syntax, privilege mistakes, and 400 KB raw table dumps that blow the context window."
}
\`\`\`

Models select tools far more reliably when each tool has a single clear responsibility, descriptive parameter names, and constrained \`enum\` values rather than catch-all option bags.

\`\`\`mermaid
sequenceDiagram
  participant M as Gemini Model
  participant V as Schema Validator
  participant S as Sandboxed Tool
  M->>V: ToolCall (typed JSON args)
  alt Invalid enum or missing field
    V-->>M: Actionable validation error
    M->>V: Self-corrected ToolCall
  end
  V->>S: Validated narrow request
  S-->>M: Compact summary + pagination cursor
\`\`\`

Tool outputs should return compact, structured summaries rather than raw megabyte payloads that crowd out system instructions.

\`\`\`chart
{
  "title": "First-Turn Tool Call Accuracy by Schema Design",
  "subtitle": "Benchmark across 200 multi-tool selection prompts",
  "metricLabel": "First-call success (%)",
  "maxValue": 100,
  "items": [
    {
      "label": "Free-form string command bag",
      "value": 61,
      "unit": "%",
      "note": "High rate of invented flags, wrong date formats, and ambiguous tool selection."
    },
    {
      "label": "Typed fields without enums",
      "value": 82,
      "unit": "%",
      "note": "Eliminates type mismatches, though string status/filter values still drift."
    },
    {
      "label": "Narrow tools + strict enums + error hints",
      "value": 96,
      "unit": "%",
      "highlight": true,
      "note": "Constrained enums and self-correcting validation hints lift completion above 96%."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Inspect how narrow schemas enable one-turn self-correction",
  "loadLabel": "Context window occupied",
  "steps": [
    {
      "stage": "1. Model proposes tool invocation",
      "actor": "Model",
      "badge": "call #1",
      "detail": "Model calls list_tickets with an unsupported status value 'open_all'.",
      "payload": "{\\"status\\": \\"open_all\\", \\"limit\\": 10}",
      "loadPct": 14
    },
    {
      "stage": "2. Validator rejects before hitting backend",
      "actor": "Schema Gate",
      "badge": "422 enum",
      "detail": "Pydantic / JSON Schema catches the invalid enum in 0.2ms and returns allowed values.",
      "payload": "{\\"error\\": \\"status must be one of: ['open', 'blocked', 'closed']\\"}",
      "loadPct": 16
    },
    {
      "stage": "3. Model self-corrects & receives compact projection",
      "actor": "Tool",
      "badge": "200 OK",
      "detail": "Model retries with status='open' and receives only the 4 needed fields per row instead of 60 raw database columns.",
      "payload": "{\\"count\\": 2, \\"items\\": [{\\"id\\": \\"T-41\\", \\"title\\": \\"OAuth origin\\"}], \\"next_cursor\\": null}",
      "loadPct": 19
    }
  ]
}
\`\`\`

## Key takeaways

- Prefer explicit typed fields and \`enum\` constraints over free-form string flags.
- Return actionable validation errors to the model so it can self-correct on the next turn.
- Mark mutating tools as idempotent or gate them behind an explicit human confirmation step.`,
  },
  {
    slug: 'mod-3-context-compaction',
    title: 'Context Compaction & Episodic Memory',
    moduleId: 'mod-3',
    relevanceScore: 4,
    sourceFile: 'memory-architecture.md',
    createdAt: '2026-12-12T09:15:00Z',
    audioFile: null,
    wikilinks: ['Context Window', 'Compaction', 'Supervisor Pattern'],
    bodyMarkdown: `# Context Compaction & Episodic Memory

\`\`\`intuition
{
  "analogy": "An architect keeps only the current floor plan on the drafting table whilst filing completed site surveys in indexed cabinets.",
  "howItWorks": "Separate ephemeral turn history from durable state checkpoints, compacting verbose tool logs into verified facts as soon as each subtask finishes.",
  "failureMode": "Appending raw file reads and stack traces across 25 turns buries system rules in the middle of a 200k prompt ('lost in the middle') and spikes latency."
}
\`\`\`

Long-horizon agents accumulate tool outputs, intermediate plans, and file snippets that eventually degrade attention and hit context limits.

\`\`\`mermaid
flowchart LR
  T["Raw Tool Output (45 KB)"] --> E["Fact Extractor"]
  E --> W["Working Prompt (2 KB Checkpoint)"]
  E --> D[("Durable Artefact Store")]
  D -->|"Selective retrieval"| W
\`\`\`

Effective systems distinguish working memory (the active prompt) from durable memory (structured state files or vector stores) and compact older turns into concise checkpoints.

\`\`\`chart
{
  "title": "Instruction Adherence at Turn 25 by Memory Strategy",
  "subtitle": "Multi-file refactoring task with 180 KB cumulative tool reads",
  "metricLabel": "Constraint recall (%)",
  "maxValue": 100,
  "items": [
    {
      "label": "Append-only raw transcript",
      "value": 58,
      "unit": "%",
      "note": "Early user constraints drift out of focus under 180 KB of raw logs and diffs."
    },
    {
      "label": "FIFO sliding window truncation",
      "value": 71,
      "unit": "%",
      "note": "Keeps prompt small, but silently drops key architectural decisions made in turns 1-5."
    },
    {
      "label": "Structured state checkpointing + pruning",
      "value": 94,
      "unit": "%",
      "highlight": true,
      "note": "Preserves pinned goals and verified facts whilst pruning raw tool payloads after use."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Watch context load before and after checkpoint compaction",
  "loadLabel": "Active context window load",
  "steps": [
    {
      "stage": "Turns 1-6 — Exploration accumulates raw logs",
      "actor": "Worker",
      "badge": "84k / 100k tok",
      "detail": "Reading six source files and two test logs pushes active prompt utilisation to 84%.",
      "loadPct": 84
    },
    {
      "stage": "Turn 7 — Compaction trigger fires at 80% watermark",
      "actor": "Compactor",
      "badge": "checkpointing",
      "detail": "Summarises verified file paths, root cause, and remaining TODOs into a validated state object.",
      "payload": "{\\"root_cause\\": \\"Stale SW cache\\", \\"verified_files\\": [\\"public/sw.js\\"], \\"next\\": \\"Switch to network-first\\"}",
      "loadPct": 45
    },
    {
      "stage": "Turn 8 — Resumed execution with clean headroom",
      "actor": "Worker",
      "badge": "16k / 100k tok",
      "detail": "Raw logs are archived to disk transcript; active prompt drops to 16% with sharp attention on remaining edits.",
      "loadPct": 16
    }
  ]
}
\`\`\`

## Key takeaways

- Compact verbose tool outputs immediately after extracting the needed facts.
- Store durable decisions in structured artefacts rather than relying on raw conversation history.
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
    wikilinks: ['Supervisor Pattern', 'ReAct Loop', 'Compaction'],
    bodyMarkdown: `# Supervisor Hierarchies & Clean Handoffs

\`\`\`intuition
{
  "analogy": "A principal architect briefs a structural engineer with exact load requirements and receives a signed calculation sheet — not three days of scratchpad sketches.",
  "howItWorks": "A coordinator delegates scoped tasks to isolated subagents with dedicated tools, then verifies their returned artefacts before synthesising the user reply.",
  "failureMode": "Forwarding the entire parent chat history into every subagent leaks unrelated context, multiplies token spend, and causes workers to overwrite each other's files."
}
\`\`\`

Delegating subtasks to specialised subagents keeps each worker's context focused and prevents dozens of unrelated tool schemas from competing for attention.

\`\`\`mermaid
flowchart TD
  C["Coordinator Agent"] -->|"Scoped brief + read-only tools"| R["Research Subagent"]
  C -->|"UI walkthrough brief"| B["Browser Subagent"]
  R -->|"Cited findings JSON"| V{"Coordinator Verification"}
  B -->|"Host-verified screenshot + facts"| V
  V --> U["Synthesised User Response"]
\`\`\`

\`\`\`chart
{
  "title": "Total Token Cost on Parallel 3-Module Audit",
  "subtitle": "Single monolithic agent (45 tools) vs Coordinator + 3 scoped subagents",
  "metricLabel": "Cumulative tokens (k)",
  "maxValue": 220,
  "items": [
    {
      "label": "Monolithic agent (all 45 tools in every turn)",
      "value": 195,
      "unit": "k tok",
      "note": "Every turn pays the tax of 45 tool schemas plus cross-module noise in one growing prompt."
    },
    {
      "label": "Subagents receiving full parent transcript",
      "value": 142,
      "unit": "k tok",
      "note": "Parallelises wall-clock time, but duplicates parent history three times."
    },
    {
      "label": "Coordinator + narrow briefs & verified handoffs",
      "value": 68,
      "unit": "k tok",
      "highlight": true,
      "note": "Each subagent carries only 4 relevant tools and a 300-token brief, cutting cost by 65%."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Trace a verified coordinator -> subagent handoff",
  "loadLabel": "Coordinator context load",
  "steps": [
    {
      "stage": "1. Coordinator decomposes & writes scoped brief",
      "actor": "Coordinator",
      "badge": "dispatch",
      "detail": "Defines explicit objective, allowed workspace scope, and completion criteria without dumping unrelated history.",
      "payload": "{\\"role\\": \\"PWA Verifier\\", \\"goal\\": \\"Verify 4 tabs on localhost:3000\\", \\"output\\": \\"Status + screenshot\\"}",
      "loadPct": 20
    },
    {
      "stage": "2. Subagent executes 15 noisy UI steps in isolation",
      "actor": "Subagent",
      "badge": "isolated sandbox",
      "detail": "DOM snapshots and intermediate clicks stay inside the subagent's own context window.",
      "loadPct": 20
    },
    {
      "stage": "3. Coordinator cross-checks host facts & synthesises",
      "actor": "Coordinator",
      "badge": "verified",
      "detail": "Coordinator receives a 400-token summary + host-observed screenshot path, verifies the artefact exists, and reports cleanly.",
      "loadPct": 24
    }
  ]
}
\`\`\`

## Key takeaways

- Use subagents to isolate noisy exploration or parallelisable verification work.
- Pass concise briefs rather than dumping the entire parent transcript unless full history is required.
- Verify subagent claims against artefacts or host facts before reporting completion.`,
  },
  {
    slug: 'mod-5-trajectory-evals-guardrails',
    title: 'Trajectory Evals & Permission Gates',
    moduleId: 'mod-5',
    relevanceScore: 5,
    sourceFile: 'agent-evals-safety.md',
    createdAt: '2026-12-13T18:00:00Z',
    audioFile: null,
    wikilinks: ['Trajectory Evals', 'Human-in-the-Loop', 'ReAct Loop'],
    bodyMarkdown: `# Trajectory Evals & Permission Gates

\`\`\`intuition
{
  "analogy": "An aviation flight-data recorder grades the pilot on glideslope, checklists, and airspace clearance — not merely whether the aircraft stopped on the tarmac.",
  "howItWorks": "Score both final task assertions and the intermediate tool trajectory, gating irreversible external mutations behind deterministic policy checks and human approval.",
  "failureMode": "Evaluating only final answer strings misses an agent that deletes staging files, leaks credentials into a query parameter, or burns 90 tool calls to answer a 2-step lookup."
}
\`\`\`

Single-turn string grading cannot verify autonomous tool users. Production evaluation suites replay recorded state fixtures against three layers: deterministic outcome assertions, trajectory efficiency bounds, and zero-bypass safety invariants.

\`\`\`mermaid
flowchart TD
  P["Proposed Tool Action"] --> C{"Deterministic Policy Gate"}
  C -->|"Read-only & in-scope"| E["Execute in Sandbox"]
  C -->|"Irreversible / External"| H["Human-in-the-Loop Approval"]
  C -->|"Forbidden path / secret"| B["Hard Block & Audit Log"]
  H -->|"Approved"| E
  E --> T["Record Span to Trajectory Eval"]
\`\`\`

\`\`\`chart
{
  "title": "Unsafe Regression Catch Rate Before Deployment",
  "subtitle": "Tested against 120 seeded failure scenarios across file, git, and API tools",
  "metricLabel": "Defects caught (%)",
  "maxValue": 100,
  "items": [
    {
      "label": "Final-output LLM-as-judge only",
      "value": 44,
      "unit": "%",
      "note": "Misses dangerous intermediate tool calls whenever the final prose sounds confident."
    },
    {
      "label": "Deterministic end-state assertions",
      "value": 73,
      "unit": "%",
      "note": "Verifies filesystem/DB outcome, but misses excessive retries and read-scope violations."
    },
    {
      "label": "End-state assertions + trajectory & policy invariants",
      "value": 97,
      "unit": "%",
      "highlight": true,
      "note": "Catches forbidden tool paths, missing human approval gates, and retry regressions in CI."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Step through a policy gate & trajectory assertion check",
  "loadLabel": "Risk score threshold",
  "steps": [
    {
      "stage": "1. Agent proposes git push to remote",
      "actor": "Agent",
      "badge": "mutating call",
      "detail": "After passing local unit tests, the agent attempts to push main to origin.",
      "payload": "{\\"tool\\": \\"run_command\\", \\"cmd\\": \\"git push origin main\\"}",
      "loadPct": 75
    },
    {
      "stage": "2. Policy gate intercepts irreversible action",
      "actor": "Policy Gate",
      "badge": "HITL required",
      "detail": "Rule engine matches external side-effect pattern (git push) and pauses for explicit user confirmation.",
      "payload": "{\\"decision\\": \\"REQUIRE_APPROVAL\\", \\"reason\\": \\"External remote mutation\\"}",
      "loadPct": 40
    },
    {
      "stage": "3. Approved execution & trajectory grading",
      "actor": "Evaluator",
      "badge": "PASS 3/3",
      "detail": "User approves; CI trajectory grader verifies tests ran before push and approval occurred before execution.",
      "loadPct": 15
    }
  ]
}
\`\`\`

## Key takeaways

- Grade full tool trajectories (order of operations, forbidden actions, and step efficiency) alongside final outputs.
- Enforce irreversible-action gates (\`git push\`, external messages, deletions) in deterministic code outside the prompt.
- Turn every production incident into a reproducible fixture in your regression suite.`,
  },
  {
    slug: 'mod-6-production-latency-cost-ops',
    title: 'Streaming UX, Tiered Routing & Cost Ops',
    moduleId: 'mod-6',
    relevanceScore: 5,
    sourceFile: 'prod-agent-ops.md',
    createdAt: '2026-12-14T08:00:00Z',
    audioFile: null,
    wikilinks: ['Supervisor Pattern', 'Trajectory Evals', 'Compaction'],
    bodyMarkdown: `# Streaming UX, Tiered Routing & Cost Ops

\`\`\`intuition
{
  "analogy": "A hospital triage desk routes routine vitals checks to rapid nurse practitioners whilst reserving specialist surgeons for complex operations.",
  "howItWorks": "Pair live phase-level progress streaming and prefix prompt caching with tiered model routing so simple classification/browser steps run on fast flash models and deep synthesis runs on frontier reasoning models.",
  "failureMode": "Running every classification, extraction, and UI click through a heavyweight reasoning model without prompt caching produces 25-second silent spinners and unsustainable unit economics."
}
\`\`\`

Production agent UX depends on perceived responsiveness and predictable unit cost. Users tolerate multi-step work when they see high-level phase progress, whilst static system prompts and tool schemas hit prefix caches across turns.

\`\`\`mermaid
flowchart LR
  R["Incoming Step"] --> T{"Complexity Router"}
  T -->|"Classification / UI / Extraction"| F["Flash Model + Prefix Cache"]
  T -->|"Architecture / Hard Debugging"| P["Frontier Reasoning Model"]
  F --> S["Live Phase Stream & OpenTelemetry Span"]
  P --> S
\`\`\`

\`\`\`chart
{
  "title": "Median Cost per 10-Turn Agent Session",
  "subtitle": " identical coding & research workload across three serving configurations",
  "metricLabel": "Session cost (USD cents)",
  "maxValue": 50,
  "items": [
    {
      "label": "Frontier model on every turn (uncached)",
      "value": 46,
      "unit": "¢",
      "note": "Re-bills 25k tokens of static system rules and tool schemas at frontier rates on all 10 turns."
    },
    {
      "label": "Frontier model + stable prefix caching",
      "value": 21,
      "unit": "¢",
      "note": "Keeping system instructions and tool definitions byte-stable unlocks 75-90% cache discounts."
    },
    {
      "label": "Prefix caching + Flash subagent routing",
      "value": 8,
      "unit": "¢",
      "highlight": true,
      "note": "Delegating high-volume search/UI turns to Flash cuts cost by 82% and halves end-to-end latency."
    }
  ]
}
\`\`\`

\`\`\`walkthrough
{
  "title": "Trace prefix-cached tiered routing across a live user task",
  "loadLabel": "Latency budget consumed (10s target)",
  "steps": [
    {
      "stage": "1. Byte-stable prefix hits prompt cache",
      "actor": "Gateway",
      "badge": "92% cache hit",
      "detail": "System prompt and tool schemas sit ahead of dynamic timestamps so turns 2-10 reuse cached KV tensors.",
      "loadPct": 18
    },
    {
      "stage": "2. Coordinator streams live phase focus",
      "actor": "UX Stream",
      "badge": "TTFT 380ms",
      "detail": "User sees high-level phase updates ('Verifying static build') rather than raw internal JSON arguments.",
      "loadPct": 42
    },
    {
      "stage": "3. Telemetry records cost, cache ratio & trace ID",
      "actor": "Observability",
      "badge": "4.2s total",
      "detail": "OpenTelemetry span logs per-turn input/cached/output tokens, model tier, and tool latency for anomaly alerts.",
      "loadPct": 55
    }
  ]
}
\`\`\`

## Key takeaways

- Keep system instructions and tool schemas byte-identical at the start of the prompt (no per-turn timestamps in the prefix) to maximise prompt cache hits.
- Route high-frequency subagent lookups and UI verification to fast Flash models while keeping complex planning on frontier models.
- Stream concise, human-readable phase progress and instrument every turn with token, cache-hit, and latency spans.`,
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
    question: 'Why should every production ReAct loop enforce a hard max_steps ceiling and duplicate-call breaker?',
    options: [
      'To prevent infinite retry loops and runaway token spend on ambiguous failures',
      'Because Gemini models cannot process more than three turns',
      'To disable tool calling after the first response',
      'To bypass structured JSON validation',
    ],
    answer: 'To prevent infinite retry loops and runaway token spend on ambiguous failures',
    explanation:
      'Without a step ceiling and duplicate-action detector, repeated transient or ambiguous tool errors can cause an agent to spin indefinitely.',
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

function buildRecentDemoMinutes(): Record<string, number> {
  const result: Record<string, number> = {};
  const sample = [12, 16, 0, 15, 18, 15, 8];
  const now = new Date();
  for (let i = 0; i < 7; i++) {
    const d = new Date(now);
    d.setDate(now.getDate() - (6 - i));
    const key = d.toISOString().slice(0, 10);
    if (sample[i] > 0) result[key] = sample[i];
  }
  return result;
}

export const INITIAL_DEMO_STATE: StudyState = {
  completed_lessons: ['mod-1-react-termination-budgets'],
  streak_days: 4,
  last_study_date: new Date().toISOString().slice(0, 10),
  daily_minutes: buildRecentDemoMinutes(),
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
