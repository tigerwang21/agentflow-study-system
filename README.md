# AgentFlow Study System

Two-part incremental learning system for **Agent Development** using Google Drive as the shared storage and state backend.

## Architecture

1. **Ingestion Pipeline (`colab/agent_dev_ingest.py`)**:
   - Runs in Google Colab (or locally with `DRIVE_MOUNT_PATH` overridden).
   - Scans `ObsidianVault/00_Inbox/Agent_Dev` for `.md`, `.txt`, `.pdf`, `.epub`, and `.mp4` files, skipping already-hashed items in `_StudyApp/manifest.json`.
   - Uses the `google-genai` SDK with Pydantic structured output to score relevance (`1-5`), assign `module_id` (`mod-1` to `mod-6`), write Markdown concept cards (`_StudyApp/lessons/<slug>.md`), append spaced-repetition questions (`_StudyApp/quiz_bank.json`), and generate MP3 audio narrations (`_StudyApp/media/<slug>.mp3`).

2. **Mobile PWA (`pwa/`)**:
   - Next.js App Router static export (`output: 'export'`) tailored for iPhone Safari standalone mode.
   - Syncs `_StudyApp/` from Google Drive via GIS + Drive REST API v3, caches everything offline with `idb-keyval`, and includes a built-in Demo Mode.

See [`pwa/README.md`](./pwa/README.md) for Google Cloud OAuth setup and Vercel deployment instructions.
