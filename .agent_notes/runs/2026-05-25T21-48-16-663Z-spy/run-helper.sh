#!/usr/bin/env bash
set +e
cd '/Users/brunocopa/Public/Git/Mirai/Local_Captain' || exit 1
set_pane_title() {
  local title="$1"
  local active
  active=$(tmux display-message -p '#{pane_id}' 2>/dev/null || true)
  tmux select-pane -t "$TMUX_PANE" -T "$title" 2>/dev/null || true
  if [ -n "$active" ] && [ "$active" != "$TMUX_PANE" ]; then
    tmux select-pane -t "$active" 2>/dev/null || true
  fi
}

set_pane_title "local-captain:helper:busy"
printf '\033]2;local-captain:helper:busy\033\\'

RUN_ID='2026-05-25T21-48-16-663Z-spy'
NOTE='.agent_notes/docs_research.md'
STATUS='/Users/brunocopa/Public/Git/Mirai/Local_Captain/.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/status.json'
RESULT='/Users/brunocopa/Public/Git/Mirai/Local_Captain/.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/result.json'
CLAIM='/Users/brunocopa/Public/Git/Mirai/Local_Captain/.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/delivery.claim'
DELIVERED='/Users/brunocopa/Public/Git/Mirai/Local_Captain/.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/delivered.json'
FOLLOWUP='.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/captain-followup.md'
MANIFEST='.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/manifest.json'
SESSION='.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-session.jsonl'
WRAPPER='.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/run-helper.sh'

write_status() {
  local state="$1"
  printf '{
  "runId": "%s",
  "state": "%s",
  "updatedAt": "%s"
}
' "$RUN_ID" "$state" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$STATUS"
}

deliver_followup() {
  mkdir "$CLAIM" 2>/dev/null || return 0
  printf '{
  "runId": "%s",
  "claimedAt": "%s",
  "followup": "%s"
}
' "$RUN_ID" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$FOLLOWUP" > "$DELIVERED"
  if tmux send-keys -t '%0' '@.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/captain-followup.md' C-m; then
    printf '
[local-captain] Follow-up delivered to captain pane: @%s
' "$FOLLOWUP"
    printf '{
  "runId": "%s",
  "state": "delivered",
  "notePath": "%s",
  "followup": "%s",
  "deliveredAt": "%s"
}
' "$RUN_ID" "$NOTE" "$FOLLOWUP" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$RESULT"
  else
    printf '
[local-captain] Follow-up delivery failed. In the captain pane, paste exactly:
%s
' '@.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/captain-followup.md'
    printf '[local-captain] Follow-up file: %s
' "$FOLLOWUP"
    printf '{
  "runId": "%s",
  "state": "delivery_failed",
  "notePath": "%s",
  "followup": "%s",
  "manualPaste": "%s",
  "failedAt": "%s"
}
' "$RUN_ID" "$NOTE" "$FOLLOWUP" '@.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/captain-followup.md' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > "$RESULT"
  fi
}

watch_note() {
  local last_size=""
  local stable=0
  for _ in $(seq 1 720); do
    if [ -s "$NOTE" ]; then
      local size
      size=$(wc -c < "$NOTE" 2>/dev/null || echo 0)
      if [ "$size" = "$last_size" ]; then
        stable=$((stable + 1))
      else
        stable=0
        last_size="$size"
      fi
      if [ "$stable" -ge 1 ]; then
        write_status note_ready
        deliver_followup
        return 0
      fi
    fi
    sleep 2
  done
}

write_status running
watch_note &
LOCAL_CAPTAIN_WATCHER=$!

LOCAL_CAPTAIN_CHILD=1 'pi' '--model' 'ollama/gemma4:e4b-mlx' '--skill' '.pi/skills' '--append-system-prompt' '.pi/AGENTS.md' '--session' '.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-session.jsonl' '@/Users/brunocopa/Public/Git/Mirai/Local_Captain/.agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-prompt.md'
PI_EXIT=$?
kill "$LOCAL_CAPTAIN_WATCHER" 2>/dev/null || true
wait "$LOCAL_CAPTAIN_WATCHER" 2>/dev/null || true

if [ ! -s "$NOTE" ]; then
  cat > "$NOTE" <<'LOCAL_CAPTAIN_FALLBACK_NOTE'
# docs-research helper did not write its expected note

Expected note: .agent_notes/docs_research.md

The helper process exited before creating a non-empty note.

Debug paths:

- Run directory: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy
- Manifest: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/manifest.json
- Helper prompt: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-prompt.md
- Session: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/helper-session.jsonl
- Wrapper: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/run-helper.sh
- Follow-up: .agent_notes/runs/2026-05-25T21-48-16-663Z-spy/captain-followup.md

LOCAL_CAPTAIN_FALLBACK_NOTE
fi

write_status helper_exited
deliver_followup
printf '
[local-captain] Agent exited with code %s. This helper pane is idle and will be reused by the next scout-first /cap-* run. Close it with Ctrl-b x if you want to recreate it.
' "$PI_EXIT"
printf '[local-captain] Debug: manifest=%s session=%s wrapper=%s follow-up=%s
' "$MANIFEST" "$SESSION" "$WRAPPER" "$FOLLOWUP"
set_pane_title "local-captain:helper:idle"
printf '\033]2;local-captain:helper:idle\033\\'
exec '/bin/zsh'
