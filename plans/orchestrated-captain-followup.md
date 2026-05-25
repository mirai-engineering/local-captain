# Plan: Orchestrated Captain Follow-up After Scout Helpers

## Context

We want to refactor the local-captain workflow so `/cap <role> ...` is not just "spawn a right-pane helper and stop." Instead, the right-pane scout/helper should gather context, write a note, then automatically return control to the original left/captain pane. The captain should read the note and continue into planning, Plannotator review, or execution depending on the requested workflow.

The user also wants to review `https://github.com/nicobailon/pi-subagents` for implementation/UI ideas, while preserving Local Captain's philosophy: visible tmux helpers, explicit handoff artifacts, and plan-first work as described in `docs/reasoning-off-and-agent-harnesses.md`.

Key findings from `pi-subagents`:

- The package is a full Pi extension with a `subagent` tool, `/run`, `/chain`, `/parallel`, async jobs, status widgets, result files, and optional intercom.
- Its README emphasizes two UX ideas relevant to us: background completion delivery back to the parent session, and a clarify/launch UI where chains can be previewed/edited before running.
- It has strong child-safety boundaries: child sessions set `PI_SUBAGENT_CHILD=1`, do not receive the parent orchestration skill/tool by default, and get runtime instructions saying they are child subagents and must not run subagents unless explicitly authorized. This validates our recent `LOCAL_CAPTAIN_CHILD=1` guard.
- Useful code ideas to adapt conceptually, not copy wholesale:
  - `src/runs/shared/pi-args.ts`: centralizes child Pi args/env and child-only runtime prompt extension.
  - `src/runs/background/result-watcher.ts`: watches result files and emits completion events.
  - `src/runs/background/async-job-tracker.ts` plus `src/tui/render.ts`: tracks async status and displays a compact widget.
  - `src/runs/foreground/chain-clarify.ts`: shows an editable TUI before running a chain; useful inspiration, but Plannotator should remain our primary approval UI.
  - `src/shared/atomic-json.ts`, `src/shared/jsonl-writer.ts`, `src/shared/file-coalescer.ts`: robust file/event utilities.
- Ideas to avoid for now: hidden background-only subagents, generic chain/parallel fanout, nested subagents, worktrees, and intercom. They are powerful, but they work against the current goal of a simple visible left/captain + right/helper tmux workflow.

Current Local Captain findings:

- The implementation lives in `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`.
- `buildPiCommand()` already centralizes child Pi launch args and sets `LOCAL_CAPTAIN_CHILD=1`.
- `buildPrompt()` already centralizes helper prompts and child no-spawn instructions.
- `spawnLocalCaptainAgent()` already knows the role, task, note path, selected brain/model, and confirmation UI.
- `spawnTmuxPane()` currently starts a shell command in a new visible tmux pane and then stops; it does not capture the original captain pane or send a follow-up.
- `docs/reasoning-off-and-agent-harnesses.md` argues for visible artifacts, human approval, and plan mode over opaque autonomous execution.

## Approach

Keep Local Captain's visible tmux scout pane as the primary UI. Add a lightweight lifecycle bridge inspired by `pi-subagents` result delivery, but use tmux and markdown files instead of hidden async workers/intercom:

1. When `/cap <role> ...` starts a helper, capture the originating captain pane id.
2. Write both a helper prompt and a captain follow-up prompt under `.agent_notes/`.
3. Start the helper in the right tmux pane as today.
4. After the helper Pi process exits, the shell wrapper sends the follow-up prompt back to the captured captain pane with `tmux send-keys`.
5. The captain pane automatically receives an instruction to read the helper note and continue according to the requested mode.

This gives all scout-first captains the same shape:

```text
captain pane -> visible helper pane -> note file -> automatic captain continuation
```

Plannotator should remain captain-owned. The helper can research and write notes, but the left/captain pane creates and submits Plannotator plans under `plans/`. Approval/feedback remains the normal Plannotator flow.

## Files to modify

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
  - add follow-up prompt generation;
  - capture captain pane id;
  - add post-helper `tmux send-keys` continuation;
  - add optional planning flags.
- `README.md`
  - document the new two-stage `/cap` behavior and examples.
- `docs/professional-local-captain-workflow.md`
  - update workflow diagrams/expectations.
- `docs/local-captain-nvim-tutorial.md`
  - update the pane UX tutorial.
- `.pi/AGENTS.md`
  - keep or refine the captain/helper separation rules.

## Reuse

Existing Local Captain code to reuse:

- `buildPiCommand()` for child Pi command assembly and model routing.
- `buildPrompt()` for helper prompt construction.
- `writeSpawnFiles()` as the place to also write follow-up prompt files.
- `spawnLocalCaptainAgent()` for role/task/note-path validation and confirmation.
- `tmuxOutput()` and `runTmux()` for capturing pane ids and sending follow-ups.
- Existing `ROLE_NOTE_PATHS`, `ROLE_CAPTAIN_NAMES`, `resolveBrainModel()`, and `parseCapArgs()`.

`pi-subagents` ideas to adapt conceptually:

- Child environment guard and child-specific runtime prompt from `src/runs/shared/pi-args.ts` / `src/runs/shared/subagent-prompt-runtime.ts`.
- Result/completion handoff through files/events from `src/runs/background/result-watcher.ts`, simplified to a shell-level `tmux send-keys` after the visible helper exits.
- Compact progress/status UI from `src/tui/render.ts` as future inspiration, but not required for this refactor.
- Clarification/editable TUI from `src/runs/foreground/chain-clarify.ts` as future inspiration for previewing planned multi-step workflows, but defer for now because Plannotator is the preferred plan UI.

## Steps

- [ ] Extend argument parsing with explicit continuation/planning flags while keeping defaults conservative:
  - `--plan`: after helper finishes, captain should create a markdown plan under `plans/`.
  - `--plannotator`: after helper finishes, captain should create and submit a Plannotator plan.
  - `--execute-after-approval`: only meaningful with Plannotator; captain should implement after Plannotator approval, not before.
- [ ] Keep ordinary `/cap <role> ...` scout-first behavior automatic only up to captain continuation: helper finishes, then captain is prompted to read the note and continue/ask the user. It should not silently plan or implement unless the task/flags explicitly request that.
- [ ] Keep `--no-scout` as direct captain mode: it should not spawn a helper or use the new follow-up mechanism because there is no right-pane lifecycle to bridge.
- [ ] Capture the captain pane id in `spawnLocalCaptainAgent()` before spawning the helper. Use the current tmux pane id rather than guessing by title.
- [ ] Refactor `writeSpawnFiles()` to also create `.agent_notes/followups/<timestamp>-<role>.md`.
- [ ] Add `buildFollowupPrompt()` that includes:
  - original role and task;
  - helper note path;
  - helper prompt path/session path if useful;
  - instruction to read the note before continuing;
  - plan/Plannotator/execute-after-approval behavior based on flags;
  - explicit statement that Plannotator approval flow must not be bypassed.
- [ ] Update the helper shell command so after `${piCommand}` exits it runs something equivalent to:
  - print the close hint in the helper pane;
  - `tmux send-keys -t <captain-pane-id> '@<followupPromptPath>' C-m`.
- [ ] Make follow-up delivery best-effort and visible:
  - if `tmux send-keys` fails, leave a clear message in the helper pane pointing to the follow-up prompt file;
  - do not kill/close the helper pane automatically;
  - document that the captain pane should be idle after launching a helper; if the user types there before helper completion, the follow-up may arrive into that prompt.
- [ ] Keep the existing child guard (`LOCAL_CAPTAIN_CHILD=1`) unchanged so the helper cannot spawn more panes.
- [ ] Update docs with examples:
  - default `/cap dev ...` = scout, note, automatic captain continuation;
  - `/cap docs --plannotator --execute-after-approval ...` = research, then captain creates Plannotator plan under `plans/`, then implements only after approval;
  - URL research example pattern without hardcoding the user's `pi-subagents` URL as a fixture.
- [ ] Add a short design note that `pi-subagents` influenced child guards, result delivery, and compact UI ideas, but Local Captain intentionally keeps visible tmux helpers and Plannotator-centric planning.

## Verification

- [ ] Start a fresh tmux + Pi captain session.
- [ ] Run a default scout-first command, e.g. `/cap dev Map the local-captain extension flow and write concise notes.`
- [ ] Confirm one visible helper pane opens and writes the expected `.agent_notes/` note.
- [ ] Confirm helper exit automatically sends the follow-up prompt to the original captain pane.
- [ ] Confirm the captain pane reads or is instructed to read the note and continues without spawning another helper.
- [ ] Confirm helper pane still refuses `/cap` and `spawn_local_captain_agent`.
- [ ] Run a docs/planning command with a harmless URL or local docs target using `--plannotator` and confirm the captain creates a plan under `plans/` and calls Plannotator review.
- [ ] Confirm implementation does not start before Plannotator approval.
- [ ] Confirm `--execute-after-approval` only affects post-approval behavior and does not interfere with denial/feedback loops.
- [ ] Confirm cancellation/refusal paths still produce readable messages and do not send misleading follow-ups.
