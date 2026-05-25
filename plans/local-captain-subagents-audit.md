# Local Captain subagents-style audit plan

## Context

Local Captain should provide a visible tmux right-pane Gemma scout so the user can watch the scout work, then reliably return control to the original captain pane and continue the requested workflow. The current flow is close but still unreliable/confusing: completion is triggered indirectly by note-file polling, some docs mention stale command surfaces, Plannotator widgets can linger, and previous experiments with `pi --print` broke the visible-pane goal.

User decisions for this revision:

- Primary command surface is exactly `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`.
- No `/cap-dev` compatibility alias.
- No generic `/cap <role>` mode for the MVP command surface.
- Default/non-Plannotator mode should auto-continue into captain execution after scout notes are ready, unless the helper note says the task is unsafe or underspecified.
- `-p`/`--plannotator` is the human-in-the-loop mode.

## Audit findings

### Current extension

Main file: `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`.

Important current pieces:

- `WORKFLOW_POLICIES` maps `code`, `spy`, `test`, `review` to command, scout role, note path, and continuation mode.
- `buildScoutPrompt()` tells the helper to use the appropriate skill, avoid spawning helpers, and write the exact note file.
- `buildFollowupPrompt()` creates yolo or Plannotator captain continuation prompts.
- `buildPiCommand()` now launches visible interactive `pi`, not `pi --print`.
- `LOCAL_CAPTAIN_CHILD=1` registers refusal commands in helper panes for `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev` and the spawn tool.
- `spawnLocalCaptainAgent()` captures the original captain pane id and sends `@.agent_notes/followups/...` back with `tmux send-keys`.
- A shell watcher polls for a non-empty note every 2s for up to 24 minutes, then sends the follow-up once via a `.sent` marker directory.

Issues to address:

- `.pi/AGENTS.md` still says “The older `/cap <role>` form still exists for compatibility,” but the current extension no longer registers generic `/cap`. This stale instruction should be removed.
- `/cap-dev` is not registered and should remain unregistered per user decision; docs should not imply it exists.
- The current watcher triggers as soon as the note file is non-empty. This can race if the helper writes the note incrementally or updates it after the first write.
- Follow-up delivery via `tmux send-keys` is useful but blind: it cannot tell whether the captain pane is busy, in Plannotator mode already, or still rendering a stale widget.
- Clearing the target note with `writeFileSync(join(projectRoot, policy.notePath), "")` is safe for known `.agent_notes` paths, but the implementation should keep using the validated relative note path and should log the run id/stamp to make each run traceable.
- Shell-script lifecycle is hard to reason about because note watching, Pi launch, fallback-note creation, follow-up delivery, and shell persistence are all in one interpolated command string.
- `spawnTmuxPane(projectRoot, command, _split)` ignores the requested split orientation.
- There is no structured run manifest/status file; debugging relies on scattered prompt, note, session, and follow-up files.

### Repo/docs/skills

- `.pi/skills/repo-scout/SKILL.md` correctly restricts scouts to read-only repo exploration and `.agent_notes/` writes.
- `.pi/skills/dev-captain/SKILL.md` is still framed as “already-approved plan” / explicit `--no-scout`, while the new default `/cap-code` behavior is scout-first then captain executes. This should be clarified so captain follow-ups are allowed to implement after scout completion.
- README and workflow docs mostly describe `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`, yolo default, and `-p` Plannotator mode, but need a consistency pass for old `/cap <role>` and old planning flags.

### `pi-subagents` patterns to borrow

From `https://github.com/nicobailon/pi-subagents`, borrow these ideas conceptually, not the hidden/background implementation wholesale:

- **Structured child env and guard** (`PI_SUBAGENT_CHILD` pattern): keep `LOCAL_CAPTAIN_CHILD=1`, and make all helper-only refusals explicit.
- **Run ids and status/result files** (`asyncDir`, `status`, `resultPath`): create a per-run Local Captain manifest/status directory instead of relying only on a note file.
- **Atomic result handoff** (`writeAtomicJson`, result watcher, completion dedupe): use an atomic `result.json` / `done.json` marker and a dedupe key so captain follow-up is sent exactly once.
- **Single output fallback** (`single-output.ts`): if the scout did not write the requested note, capture/point to final output/session and create a fallback note deterministically.
- **Completion dedupe** (`completion-dedupe.ts`): replace the `.sent` directory hack with an explicit `deliveredAt` marker or atomic claim file.
- **Compact UI/status philosophy** (`render.ts`): preserve visible tmux panes, but keep parent notifications concise and file/path-based.
- **No uncontrolled nesting** (`fanout-child.ts`): keep child panes unable to spawn more helpers.

Do not borrow for this MVP:

- Hidden/background-only subagents.
- Generic natural-language delegation replacing the explicit `/cap-*` commands.
- Worktree orchestration.
- Nested fanout/intercom.
- Parallel agents.

## Approach

Make Local Captain a visible-tmux variant of a structured parent/child lifecycle:

1. Captain creates a run id and run directory under `.agent_notes/runs/<stamp>-<workflow>/`.
2. Captain writes a manifest/status file with original task, workflow, note path, prompt path, follow-up path, captain pane id, helper pane title, session path, and state.
3. Captain opens a visible right-pane interactive `pi` helper using Gemma/scout model routing.
4. Helper is instructed to write the exact note path and, ideally, a run completion marker if possible via normal file write instructions.
5. A small wrapper/watcher waits for a **stable non-empty note** or process exit, not just first non-empty byte.
6. Watcher atomically claims delivery, writes/updates `result.json`, and sends exactly one captain follow-up to the captured pane.
7. Yolo follow-up tells the captain to read the note and execute the workflow objective immediately unless unsafe/underspecified.
8. Plannotator follow-up sends `/plannotator`, then loads the follow-up, and tells the captain to create/submit a plan under `plans/` with no pre-plan confirmation.

## Files to modify

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
- `.pi/AGENTS.md`
- `.pi/skills/dev-captain/SKILL.md`
- `README.md`
- `docs/professional-local-captain-workflow.md`
- `docs/local-captain-nvim-tutorial.md`
- `docs/ollama-local-models.md`
- Optional new docs note: `docs/local-captain-lifecycle.md`

## Reuse

Keep/reuse:

- `LOCAL_CAPTAIN_CHILD=1` guard and helper command refusals.
- `WORKFLOW_POLICIES` as the command-to-workflow map.
- `buildScoutPrompt()` / `buildFollowupPrompt()` as the main natural-language contracts.
- `.agent_notes/spawn_prompts/`, `.agent_notes/followups/`, `.agent_notes/sessions/`.
- Current visible interactive `pi` helper command.
- `resolveBrainModel()` environment model routing.

Refactor/reuse differently:

- Move lifecycle shell logic into a generated per-run wrapper script under `.agent_notes/runs/<run-id>/run-helper.sh` for readability/debuggability.
- Replace note-only polling with stable-note/process-exit + atomic delivery marker.
- Replace `.sent` directory marker with `.agent_notes/runs/<run-id>/delivered.json` or an atomic claim file.

## Steps

- [ ] Remove stale docs/instructions that mention generic `/cap <role>`, `/cap-dev`, `--plan`, or `--execute-after-approval` as active command surfaces.
- [ ] Keep only `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`, plus `/cap-start` and internal `spawn_local_captain_agent`.
- [ ] Update `.pi/AGENTS.md` to say no compatibility aliases and no generic `/cap` for MVP.
- [ ] Update `dev-captain` skill wording so scout-first `/cap-code` follow-ups are authorized to implement in yolo mode after reading the scout note.
- [ ] Add a `LocalCaptainRun` manifest structure in the extension and write it under `.agent_notes/runs/<run-id>/manifest.json`.
- [ ] Write per-run files: helper prompt, captain follow-up, session path, wrapper script path, status/result/delivery marker paths.
- [ ] Change the helper wrapper to wait for the note file to be stable for one polling interval before delivering follow-up.
- [ ] On helper exit, if the note is still empty, write a fallback note that includes prompt/session/run paths and then deliver follow-up.
- [ ] Make delivery exactly-once by atomically claiming a delivery marker before `tmux send-keys`.
- [ ] Improve failure messages in the helper pane if `tmux send-keys` fails, including the exact follow-up path to paste manually.
- [ ] Respect the requested split option or remove the unused split parameter from docs/API.
- [ ] For `-p`, send `/plannotator` only if entering HITL mode, then send the follow-up after a short delay; document `/plannotator` as the way to clear stale widgets.
- [ ] Add concise lifecycle docs explaining run directories and how to debug a failed handoff.

## Verification

Manual smoke tests in fresh tmux/Pi sessions:

1. `/cap-code -y -n .agent_notes/smoke_code.md <small safe docs/code task>`
   - Right pane is visible interactive Pi/Gemma.
   - Helper writes note.
   - Follow-up is delivered once after note stabilizes.
   - Captain reads note and starts implementation automatically.
2. `/cap-spy -y -n .agent_notes/smoke_spy.md <research/map task>`
   - Captain produces requested research artifact/summary after scout.
3. `/cap-test -y -n .agent_notes/smoke_test.md <triage/fix task>`
   - Captain continues into requested test triage/fix behavior.
4. `/cap-rev -y -n .agent_notes/smoke_review.md <review task>`
   - Captain produces review findings or applies requested cleanup.
5. `/cap-code -y -p <small plan-worthy task>`
   - Scout runs visibly.
   - Captain enters Plannotator mode.
   - Captain writes a plan under `plans/` and calls `plannotator_submit_plan`.
   - Approval/feedback/denial follows normal Plannotator flow.
6. `/cap-code --no-scout -b cap <direct task>`
   - No helper pane opens.
   - Direct captain prompt appears in current pane.
7. In helper pane, `/cap-code nested task` refuses via `LOCAL_CAPTAIN_CHILD=1`.
8. Force helper note failure with an impossible/contradictory scout prompt; confirm fallback note and follow-up are still created.
9. Check `.agent_notes/runs/<run-id>/manifest.json`, `result.json`, and delivery marker for each run.
