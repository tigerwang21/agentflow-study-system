#!/usr/bin/env bash
set -euo pipefail

# Installs and loads the daily 07:00 (Europe/London) macOS launchd job for AgentFlow ingestion.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
RUNTIME_DIR="$HOME/.local/share/agentflow-ingest"
PLIST_PATH="$HOME/Library/LaunchAgents/io.agentflow.daily-ingest.plist"
LABEL="io.agentflow.daily-ingest"

mkdir -p "$RUNTIME_DIR/logs"
cp "$SCRIPT_DIR/agent_dev_ingest.py" "$RUNTIME_DIR/agent_dev_ingest.py"
cp "$SCRIPT_DIR/requirements.txt" "$RUNTIME_DIR/requirements.txt"

if [ ! -x "$RUNTIME_DIR/.venv/bin/python" ]; then
  /Users/tiger/.local/bin/uv venv --python /opt/homebrew/bin/python3.12 "$RUNTIME_DIR/.venv"
fi
/Users/tiger/.local/bin/uv pip install --python "$RUNTIME_DIR/.venv/bin/python" -r "$RUNTIME_DIR/requirements.txt"

cat > "$RUNTIME_DIR/run_daily_ingest.sh" << 'RUNNER'
#!/usr/bin/env bash
set -euo pipefail

RUNTIME_DIR="$HOME/.local/share/agentflow-ingest"
ENV_FILE="$HOME/.hermes/.env"
DRIVE_ROOT="$HOME/Library/CloudStorage/GoogleDrive-beihu.wang@gmail.com/My Drive"

echo "=== [$(date -u +"%Y-%m-%dT%H:%M:%SZ")] Starting AgentFlow daily ingestion ==="

if [ -f "$ENV_FILE" ]; then
  GEMINI_KEY="$(awk -F= '/^GEMINI_API_KEY=/{sub(/^[^=]*=/,""); print; exit}' "$ENV_FILE" | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
  if [ -z "$GEMINI_KEY" ]; then
    GEMINI_KEY="$(awk -F= '/^GOOGLE_API_KEY=/{sub(/^[^=]*=/,""); print; exit}' "$ENV_FILE" | sed -e 's/^"//' -e 's/"$//' -e "s/^'//" -e "s/'$//")"
  fi
  export GEMINI_API_KEY="$GEMINI_KEY"
fi

if [ -z "${GEMINI_API_KEY:-}" ]; then
  echo "ERROR: GEMINI_API_KEY not found in ~/.hermes/.env" >&2
  exit 1
fi

export DRIVE_MOUNT_PATH="$DRIVE_ROOT"
export AGENTFLOW_INBOX_DIR="$DRIVE_ROOT/ObsidianVault/00_Inbox/Agent_Dev"
export AGENTFLOW_STUDY_APP_DIR="$DRIVE_ROOT/_StudyApp"
export AGENTFLOW_UNASSIGN="false"
export GEMINI_MODEL="${GEMINI_MODEL:-gemini-2.5-flash}"

exec "$RUNTIME_DIR/.venv/bin/python" "$RUNTIME_DIR/agent_dev_ingest.py"
RUNNER

chmod 700 "$RUNTIME_DIR/run_daily_ingest.sh"

cat > "$PLIST_PATH" << PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>${RUNTIME_DIR}/run_daily_ingest.sh</string>
  </array>
  <key>WorkingDirectory</key>
  <string>${RUNTIME_DIR}</string>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>7</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>${RUNTIME_DIR}/logs/launchd.out.log</string>
  <key>StandardErrorPath</key>
  <string>${RUNTIME_DIR}/logs/launchd.err.log</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
    <key>PYTHONUNBUFFERED</key>
    <string>1</string>
  </dict>
</dict>
</plist>
PLIST

launchctl bootout "gui/$(id -u)/${LABEL}" 2>/dev/null || true
launchctl bootstrap "gui/$(id -u)" "$PLIST_PATH"
launchctl enable "gui/$(id -u)/${LABEL}"
echo "Installed and loaded ${LABEL} (daily at 07:00 local time)."
