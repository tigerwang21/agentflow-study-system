"""AgentFlow Study System — Google Colab Incremental Ingestion Pipeline.

Scans an Obsidian Inbox folder on Google Drive for new or modified learning
materials (.md, .txt, .pdf, .epub, .mp4), analyses them with Gemini using
structured Pydantic output (including Mermaid diagrams, quantitative charts,
mental models, and interactive execution walkthroughs), and populates the
`_StudyApp` folder on Drive for the AgentFlow mobile PWA.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal, Optional

from bs4 import BeautifulSoup
import ebooklib
from ebooklib import epub
from google import genai
from google.genai import types
from pydantic import BaseModel, Field

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------

DRIVE_MOUNT_PATH = Path(os.environ.get("DRIVE_MOUNT_PATH", "/content/drive"))
INBOX_DIR = Path(
    os.environ.get(
        "AGENTFLOW_INBOX_DIR",
        str(DRIVE_MOUNT_PATH / "MyDrive/ObsidianVault/00_Inbox/Agent_Dev"),
    )
)
STUDY_APP_DIR = Path(
    os.environ.get(
        "AGENTFLOW_STUDY_APP_DIR",
        str(DRIVE_MOUNT_PATH / "MyDrive/_StudyApp"),
    )
)

SUPPORTED_EXTENSIONS = {".md", ".txt", ".pdf", ".epub", ".mp4"}
DEFAULT_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
MAX_TEXT_CHARS = 120_000
MIN_RELEVANCE_SCORE = 3

DEFAULT_CURRICULUM = {
    "title": "Agent Development",
    "modules": [
        {
            "id": "mod-1",
            "title": "Foundations & Agent Loops",
            "description": "Core reasoning-acting loops, ReAct, state machines, and termination criteria.",
            "order": 1,
        },
        {
            "id": "mod-2",
            "title": "Tool Use & Function Calling",
            "description": "Schema design, tool routing, sandboxing, retries, and structured outputs.",
            "order": 2,
        },
        {
            "id": "mod-3",
            "title": "Memory, Context & RAG",
            "description": "Short-term context windows, episodic memory, semantic retrieval, and compaction.",
            "order": 3,
        },
        {
            "id": "mod-4",
            "title": "Multi-Agent Orchestration",
            "description": "Subagents, supervisor hierarchies, message passing, handoffs, and shared state.",
            "order": 4,
        },
        {
            "id": "mod-5",
            "title": "Evaluation, Safety & Guardrails",
            "description": "Trajectory evals, deterministic checks, human-in-the-loop gates, and permissions.",
            "order": 5,
        },
        {
            "id": "mod-6",
            "title": "Production Operations & UX",
            "description": "Streaming, latency budgets, cost control, observability, and resilient deployment.",
            "order": 6,
        },
    ],
}


# ---------------------------------------------------------------------------
# Structured Output Schema (Pydantic)
# ---------------------------------------------------------------------------


class IntuitionBlock(BaseModel):
    analogy: str = Field(
        description="Concrete real-world physical or systems analogy that makes the concept click immediately."
    )
    howItWorks: str = Field(
        description="One crisp sentence explaining the underlying engineering mechanism."
    )
    failureMode: str = Field(
        description="Concrete production failure mode when this pattern is omitted or misconfigured."
    )


class ChartBarItem(BaseModel):
    label: str = Field(description="Strategy or configuration being compared.")
    value: float = Field(description="Numeric metric value for bar length.")
    unit: str = Field(description="Short unit suffix such as '%', 'k tok', or 'ms'.")
    highlight: bool = Field(
        default=False, description="True for the recommended architectural approach."
    )
    note: str = Field(
        description="One-sentence engineering takeaway shown when the learner taps this bar."
    )


class ConceptChartBlock(BaseModel):
    title: str = Field(description="Quantitative trade-off or benchmark chart title.")
    subtitle: str = Field(description="Brief context on what is being compared.")
    metricLabel: str = Field(description="Short metric category label, e.g. 'Context efficiency'.")
    maxValue: float = Field(description="Upper bound of the chart axis.")
    items: list[ChartBarItem] = Field(
        min_length=3,
        max_length=4,
        description="Three to four comparative bars contrasting naive vs recommended approaches.",
    )


class WalkthroughStepItem(BaseModel):
    stage: str = Field(description="Short step heading, e.g. 'Turn 1 — Schema validation'.")
    actor: str = Field(description="Component acting at this step, e.g. 'Planner' or 'Compactor'.")
    badge: str = Field(description="Short status badge, e.g. '16k tok' or '200 OK'.")
    detail: str = Field(description="Clear explanation of what happens at this step.")
    payload: Optional[str] = Field(
        default=None,
        description="Optional compact JSON or state snippet illustrating the data flowing at this step.",
    )
    loadPct: int = Field(
        ge=0,
        le=100,
        description="Illustrative context or budget utilisation percentage (0-100) at this step.",
    )


class WalkthroughBlock(BaseModel):
    title: str = Field(description="Title of the interactive step-by-step execution trace.")
    loadLabel: str = Field(
        description="Label for the percentage gauge, e.g. 'Active context window load'."
    )
    steps: list[WalkthroughStepItem] = Field(
        min_length=3,
        max_length=5,
        description="Ordered execution trace steps the learner can step through interactively.",
    )


class QuizItem(BaseModel):
    question: str = Field(description="Clear, self-contained question testing a key concept.")
    options: list[str] = Field(
        description="Four concise multiple-choice options."
    )
    answer: str = Field(description="Exact text of the correct option.")
    explanation: str = Field(description="Brief explanation of why this answer is correct.")


class LessonAnalysis(BaseModel):
    relevance_score: int = Field(
        ge=1,
        le=5,
        description="Relevance to Agent Development from 1 (unrelated) to 5 (core agent engineering).",
    )
    module_id: Literal["mod-1", "mod-2", "mod-3", "mod-4", "mod-5", "mod-6"] = Field(
        description="Best matching curriculum module from mod-1 to mod-6."
    )
    title: str = Field(description="Concise, descriptive title for the concept card.")
    intuition: IntuitionBlock = Field(
        description="Mental model analogy, core mechanism, and production failure mode."
    )
    summary: str = Field(
        description="Two clear paragraphs summarising the core engineering ideas in British English."
    )
    mermaid_diagram: str = Field(
        description=(
            "Valid Mermaid diagram (flowchart TD, flowchart LR, or sequenceDiagram) without "
            "markdown code fences. Always wrap node labels in double quotes, e.g. A[\"Step label\"]."
        )
    )
    chart: ConceptChartBlock = Field(
        description="Quantitative comparison chart illustrating the architectural trade-off."
    )
    walkthrough: WalkthroughBlock = Field(
        description="Interactive step-by-step execution trace showing the concept in action."
    )
    key_takeaways: list[str] = Field(
        min_length=3,
        max_length=6,
        description="Actionable architectural takeaways for agent builders.",
    )
    wikilinks: list[str] = Field(
        default_factory=list,
        description="Obsidian concept names without brackets, e.g. ['ReAct Loop', 'Tool Calling'].",
    )
    narration_script: str = Field(
        description="Natural spoken audio script (2-4 minutes) explaining the lesson for commuters."
    )
    quiz_questions: list[QuizItem] = Field(
        min_length=2,
        max_length=5,
        description="Spaced-repetition quiz questions derived from the material.",
    )


# ---------------------------------------------------------------------------
# Environment & Drive Helpers
# ---------------------------------------------------------------------------


def mount_google_drive() -> None:
    """Mount Google Drive when running inside Google Colab."""
    try:
        from google.colab import drive  # type: ignore

        if not (DRIVE_MOUNT_PATH / "MyDrive").exists():
            drive.mount(str(DRIVE_MOUNT_PATH))
    except ImportError:
        print("Not running in Google Colab; skipping drive.mount().")


def get_gemini_api_key() -> str:
    """Read GEMINI_API_KEY from Colab userdata with fallback to os.environ."""
    try:
        from google.colab import userdata  # type: ignore

        key = userdata.get("GEMINI_API_KEY")
        if key:
            return key
    except Exception:
        pass

    key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not key:
        raise RuntimeError(
            "GEMINI_API_KEY not found in google.colab.userdata or environment variables."
        )
    return key


def ensure_study_app_structure() -> dict[str, Path]:
    """Create _StudyApp directories and default state files if absent."""
    lessons_dir = STUDY_APP_DIR / "lessons"
    media_dir = STUDY_APP_DIR / "media"
    lessons_dir.mkdir(parents=True, exist_ok=True)
    media_dir.mkdir(parents=True, exist_ok=True)

    manifest_path = STUDY_APP_DIR / "manifest.json"
    quiz_bank_path = STUDY_APP_DIR / "quiz_bank.json"
    curriculum_path = STUDY_APP_DIR / "curriculum.json"

    if not manifest_path.exists():
        manifest_path.write_text(json.dumps({"items": {}}, indent=2), encoding="utf-8")
    if not quiz_bank_path.exists():
        quiz_bank_path.write_text(json.dumps({"questions": []}, indent=2), encoding="utf-8")
    if not curriculum_path.exists():
        curriculum_path.write_text(json.dumps(DEFAULT_CURRICULUM, indent=2), encoding="utf-8")

    return {
        "lessons": lessons_dir,
        "media": media_dir,
        "manifest": manifest_path,
        "quiz_bank": quiz_bank_path,
        "curriculum": curriculum_path,
    }


def compute_sha256(file_path: Path) -> str:
    """Compute SHA-256 hex digest of a file in chunks."""
    digest = hashlib.sha256()
    with file_path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def slugify(text: str) -> str:
    """Convert a title or filename stem into a URL-safe slug."""
    cleaned = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return cleaned or "untitled-lesson"


# ---------------------------------------------------------------------------
# Content Extraction & Gemini Analysis
# ---------------------------------------------------------------------------


def extract_epub_text(epub_path: Path) -> str:
    """Extract readable text from an EPUB archive using ebooklib and BeautifulSoup."""
    book = epub.read_epub(str(epub_path))
    chapters: list[str] = []
    for item in book.get_items_of_type(ebooklib.ITEM_DOCUMENT):
        soup = BeautifulSoup(item.get_content(), "html.parser")
        for tag in soup(["script", "style", "nav"]):
            tag.decompose()
        text = soup.get_text(separator="\n", strip=True)
        if text:
            chapters.append(text)
    return "\n\n".join(chapters)[:MAX_TEXT_CHARS]


def wait_for_file_active(client: genai.Client, file_name: str, timeout_s: int = 300):
    """Poll the Gemini Files API until an uploaded file is ACTIVE."""
    deadline = time.time() + timeout_s
    while time.time() < deadline:
        file_info = client.files.get(name=file_name)
        state_name = getattr(getattr(file_info, "state", None), "name", None)
        if state_name in (None, "ACTIVE"):
            return file_info
        if state_name == "FAILED":
            raise RuntimeError(f"Gemini file processing failed for {file_name}.")
        time.sleep(3)
    raise TimeoutError(f"Timed out waiting for {file_name} to become ACTIVE.")


def analyse_source(
    client: genai.Client,
    file_path: Path,
    model: str = DEFAULT_MODEL,
) -> LessonAnalysis:
    """Send a source file to Gemini and return a validated LessonAnalysis."""
    ext = file_path.suffix.lower()
    prompt = (
        "You are an expert AI systems architect curating a visual, interactive curriculum on "
        "Agent Development (modules mod-1 through mod-6: Foundations & Agent Loops; "
        "Tool Use & Function Calling; Memory, Context & RAG; Multi-Agent Orchestration; "
        "Evaluation, Safety & Guardrails; Production Operations & UX). "
        "Analyse the provided material in British English: score relevance (1-5), assign module_id, "
        "build a concrete mental-model intuition block, generate a clean Mermaid architecture or "
        "sequence diagram (quote node labels, no code fences), construct a quantitative trade-off "
        "comparison chart, design a 3-5 step interactive execution walkthrough, extract key "
        "takeaways and Obsidian wikilinks, write a natural audio narration script, and create "
        "spaced-repetition quiz questions."
    )

    uploaded_file = None
    try:
        if ext in {".pdf", ".mp4"}:
            uploaded_file = client.files.upload(file=str(file_path))
            uploaded_file = wait_for_file_active(client, uploaded_file.name)
            contents: list[object] = [uploaded_file, prompt]
        elif ext == ".epub":
            epub_text = extract_epub_text(file_path)
            contents = [f"{prompt}\n\n--- SOURCE TEXT ---\n{epub_text}"]
        else:
            raw_text = file_path.read_text(encoding="utf-8", errors="replace")[:MAX_TEXT_CHARS]
            contents = [f"{prompt}\n\n--- SOURCE TEXT ---\n{raw_text}"]

        response = client.models.generate_content(
            model=model,
            contents=contents,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_json_schema=LessonAnalysis.model_json_schema(),
            ),
        )
        return LessonAnalysis.model_validate_json(response.text)
    finally:
        if uploaded_file is not None:
            try:
                client.files.delete(name=uploaded_file.name)
            except Exception as exc:
                print(f"Warning: failed to delete remote file {uploaded_file.name}: {exc}")


# ---------------------------------------------------------------------------
# Output Writers
# ---------------------------------------------------------------------------


def generate_audio_narration(script: str, output_path: Path) -> bool:
    """Generate an MP3 narration file using gTTS, falling back cleanly if unavailable."""
    try:
        from gtts import gTTS  # type: ignore
    except ImportError:
        print("gTTS is not installed; skipping MP3 narration generation.")
        return False

    try:
        tts = gTTS(text=script, lang="en", tld="co.uk")
        tts.save(str(output_path))
        return True
    except Exception as exc:
        print(f"Warning: TTS generation failed for {output_path.name}: {exc}")
        return False


def sanitise_mermaid_code(raw: str) -> str:
    """Strip accidental markdown fences and quote labels containing parentheses."""
    cleaned = re.sub(r"^```(?:mermaid)?\s*|\s*```$", "", raw.strip(), flags=re.MULTILINE)
    cleaned = re.sub(r'\[([^\]"\n]*\([^\]"\n]*\)[^\]"\n]*)\]', r'["\1"]', cleaned)
    return cleaned.strip()


def write_lesson_markdown(
    analysis: LessonAnalysis,
    slug: str,
    source_path: Path,
    lessons_dir: Path,
    has_audio: bool,
) -> Path:
    """Write a visual Markdown concept card with diagram, chart, simulator, and wikilinks."""
    now_iso = datetime.now(timezone.utc).isoformat()
    formatted_links = [f"[[{link.strip('[]')}]]" for link in analysis.wikilinks]
    takeaways_md = "\n".join(f"- {item}" for item in analysis.key_takeaways)
    links_md = " ".join(formatted_links) if formatted_links else "None"

    intuition_json = json.dumps(analysis.intuition.model_dump(), indent=2)
    mermaid_clean = sanitise_mermaid_code(analysis.mermaid_diagram)
    chart_json = json.dumps(analysis.chart.model_dump(), indent=2)
    walkthrough_json = json.dumps(analysis.walkthrough.model_dump(exclude_none=True), indent=2)

    frontmatter_lines = [
        "---",
        f'title: "{analysis.title.replace(chr(34), chr(39))}"',
        f"module_id: {analysis.module_id}",
        f"relevance_score: {analysis.relevance_score}",
        f'source_file: "{source_path.name}"',
        f'created_at: "{now_iso}"',
        f"audio_file: {f'{slug}.mp3' if has_audio else 'null'}",
        "wikilinks:",
        *[f'  - "{link.strip("[]")}"' for link in analysis.wikilinks],
        "---",
    ]

    body = (
        f"\n# {analysis.title}\n\n"
        f"```intuition\n{intuition_json}\n```\n\n"
        f"{analysis.summary}\n\n"
        f"```mermaid\n{mermaid_clean}\n```\n\n"
        f"```chart\n{chart_json}\n```\n\n"
        f"```walkthrough\n{walkthrough_json}\n```\n\n"
        f"## Key takeaways\n\n"
        f"{takeaways_md}\n\n"
        f"## Connected concepts\n\n"
        f"{links_md}\n"
    )

    lesson_path = lessons_dir / f"{slug}.md"
    lesson_path.write_text("\n".join(frontmatter_lines) + body, encoding="utf-8")
    return lesson_path


def append_quiz_questions(
    analysis: LessonAnalysis,
    slug: str,
    quiz_bank_path: Path,
) -> int:
    """Append newly generated quiz questions to _StudyApp/quiz_bank.json."""
    data = json.loads(quiz_bank_path.read_text(encoding="utf-8"))
    existing = data.get("questions", [])
    existing_ids = {q.get("id") for q in existing}

    added = 0
    for idx, item in enumerate(analysis.quiz_questions, start=1):
        qid = f"{slug}-q{idx}"
        if qid in existing_ids:
            continue
        existing.append(
            {
                "id": qid,
                "module_id": analysis.module_id,
                "lesson_slug": slug,
                "question": item.question,
                "options": item.options,
                "answer": item.answer,
                "explanation": item.explanation,
            }
        )
        added += 1

    data["questions"] = existing
    quiz_bank_path.write_text(json.dumps(data, indent=2), encoding="utf-8")
    return added


# ---------------------------------------------------------------------------
# Main Pipeline
# ---------------------------------------------------------------------------


def run_ingestion(unassign_when_done: bool = True, model: str = DEFAULT_MODEL) -> dict[str, int]:
    """Run incremental ingestion from INBOX_DIR into _StudyApp."""
    mount_google_drive()
    api_key = get_gemini_api_key()
    client = genai.Client(api_key=api_key)
    paths = ensure_study_app_structure()

    manifest = json.loads(paths["manifest"].read_text(encoding="utf-8"))
    recorded_items: dict = manifest.setdefault("items", {})

    if not INBOX_DIR.exists():
        print(f"Inbox directory does not exist yet: {INBOX_DIR}")
        INBOX_DIR.mkdir(parents=True, exist_ok=True)
        return {"scanned": 0, "processed": 0, "skipped": 0, "low_relevance": 0}

    candidates = sorted(
        p for p in INBOX_DIR.rglob("*") if p.is_file() and p.suffix.lower() in SUPPORTED_EXTENSIONS
    )

    stats = {"scanned": len(candidates), "processed": 0, "skipped": 0, "low_relevance": 0}

    for file_path in candidates:
        rel_path = str(file_path.relative_to(INBOX_DIR))
        file_hash = compute_sha256(file_path)
        prev = recorded_items.get(rel_path)

        if prev and prev.get("sha256") == file_hash:
            stats["skipped"] += 1
            continue

        print(f"Analysing: {rel_path}")
        analysis = analyse_source(client, file_path, model=model)
        slug = slugify(f"{analysis.module_id}-{file_path.stem}")

        if analysis.relevance_score < MIN_RELEVANCE_SCORE:
            stats["low_relevance"] += 1
            recorded_items[rel_path] = {
                "sha256": file_hash,
                "processed_at": datetime.now(timezone.utc).isoformat(),
                "relevance_score": analysis.relevance_score,
                "module_id": analysis.module_id,
                "lesson_slug": None,
                "status": "skipped_low_relevance",
            }
            continue

        audio_path = paths["media"] / f"{slug}.mp3"
        has_audio = generate_audio_narration(analysis.narration_script, audio_path)
        write_lesson_markdown(analysis, slug, file_path, paths["lessons"], has_audio)
        added_q = append_quiz_questions(analysis, slug, paths["quiz_bank"])

        recorded_items[rel_path] = {
            "sha256": file_hash,
            "processed_at": datetime.now(timezone.utc).isoformat(),
            "relevance_score": analysis.relevance_score,
            "module_id": analysis.module_id,
            "lesson_slug": slug,
            "has_audio": has_audio,
            "questions_added": added_q,
            "status": "ingested",
        }
        paths["manifest"].write_text(json.dumps(manifest, indent=2), encoding="utf-8")
        stats["processed"] += 1

    paths["manifest"].write_text(json.dumps(manifest, indent=2), encoding="utf-8")
    print(f"Ingestion complete: {stats}")

    if unassign_when_done:
        try:
            from google.colab import runtime  # type: ignore

            print("Unassigning Colab runtime...")
            runtime.unassign()
        except ImportError:
            print("Not running in Google Colab; skipping runtime.unassign().")

    return stats


if __name__ == "__main__":
    # Set AGENTFLOW_UNASSIGN=false when running interactively to keep the runtime alive.
    should_unassign = os.environ.get("AGENTFLOW_UNASSIGN", "true").lower() != "false"
    run_ingestion(unassign_when_done=should_unassign)
