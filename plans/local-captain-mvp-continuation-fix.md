# Plan: Local Captain MVP continuation fix

## Context

The current Local Captain flow only completes the first half of the intended workflow: `/cap-*` opens a visible Gemma scout pane, the scout gathers context, and a follow-up prompt is sent to the captain pane. The captain follow-up is too passive for the MVP: default/yolo mode summarizes/asks instead of continuing, and planning mode should be a single `-p`/Plannotator path. The intended system is four role workflows where Gemma does initial low-cost reading/search, then the captain pane continues automatically according to the command and `-p` flag.

Observed issues:

- `/cap-rev ...` spawned a helper and the helper produced review content, but did not reliably write `.agent_notes/review.md` until we tightened the helper prompt.
- The follow-up for ordinary mode currently says to summarize and ask before implementation, so the captain stops instead of continuing role-specific work.
- Planning support should be simplified to `-p`/`--plannotator`; the MVP needs verification that it toggles Plannotator in the captain pane and submits a plan automatically after scout notes.
- `/cap-code`, `/cap-spy`, `/cap-test`, and `/cap-rev` should become the primary and only user-facing workflow commands for the MVP; the older generic `/cap <role>` and compatibility aliases should be removed or disabled from the public command surface.

## Approach

Simplify the extension around four explicit workflow commands and two execution modes instead of a generic role router. Keep the visible Gemma scout pane and child guard. After the scout writes the note or exits, inject a role-specific captain continuation prompt that either runs in default yolo mode or enters Plannotator human-in-the-loop mode.

Execution modes:

- Default/yolo: `/cap-code <task>`, `/cap-spy <task>`, `/cap-test <task>`, `/cap-rev <task>` run Gemma scout first, then the captain pane continues automatically and performs the role objective without another confirmation prompt.
- Plannotator/HITL: add `-p` to any of the four commands, e.g. `/cap-code -p <task>`. The command still runs Gemma scout first, then the captain automatically enters Plannotator mode, creates a plan under `plans/`, and calls `plannotator_submit_plan`; the browser UI/default Plannotator flow handles approval, feedback, and execution.

Recommended MVP semantics:

- `/cap-code <task>`: scout first, then captain model reads the note and implements the requested code/docs change automatically.
- `/cap-spy <task>`: scout/research first, then captain produces the requested research artifact/summary automatically; if the task requests a repo change, captain applies it.
- `/cap-test <task>`: scout/triage first, then captain applies the requested fix or produces the requested test/triage result automatically.
- `/cap-rev <task>`: scout/review first, then captain produces review findings and, if the task asks for cleanup/fixes, applies them automatically.
- `-p` on any of the four commands switches to Plannotator mode: scout first, then captain creates and submits a Plannotator plan with no extra chat confirmation before the browser UI appears.
- `--no-scout`: stay direct in the captain pane and do not use follow-up lifecycle; still follow the same yolo vs `-p` mode semantics where applicable.

## Files to modify

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
- `README.md`
- `docs/professional-local-captain-workflow.md`
- `docs/local-captain-nvim-tutorial.md`
- `docs/ollama-local-models.md` if examples mention old/default behavior

## Reuse

- `parseCapArgs()` already handles much of the option parsing and can be simplified to the MVP flags: `-p`/`--plannotator`, `--no-scout`, `-b`/`--brain`, `-m`/`--model`, `-n`/`--note`, and `-y`/`--yes`.
- `buildFollowupPrompt()` is the right place to encode role-specific captain continuation behavior.
- `writeSpawnFiles()` already writes both scout prompt and follow-up prompt.
- `spawnLocalCaptainAgent()` already captures `captainPaneId` and sends `/plannotator` before the follow-up when requested.
- `buildPrompt()` now explicitly tells helpers to call `write` for the note file; keep that fix.
- `LOCAL_CAPTAIN_CHILD=1` guard and child command refusals should remain unchanged.

## Steps

- [ ] Replace the generic `/cap <role>` command as the main path with four explicit commands: `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`.
- [ ] Remove or hide old compatibility command surfaces (`/cap <role>` and `/spawn-local-captain`) from the MVP unless they are needed internally; docs should only teach the four explicit commands.
- [ ] Add a small workflow policy helper in `local-captain-tmux.ts` that maps command plus flags to `{ workflow, scoutRole, notePath, continuationMode }`.
- [ ] Simplify flags: remove `--plan` and `--execute-after-approval`; use `-p`/`--plannotator` as the only planning/HITL flag.
- [ ] Rewrite `buildFollowupPrompt()` to include role-specific captain instructions for code/spy/test/review yolo continuation.
- [ ] Ensure `-p`/`--plannotator` sends `/plannotator` then the follow-up to the original captain pane, and the follow-up explicitly instructs use of `plannotator_submit_plan`.
- [ ] Rely on default Plannotator behavior after approval/denial/feedback; do not add a second local-captain-specific execute-after-approval flag.
- [ ] Keep helpers visible/interactively running `pi` rather than `pi --print`.
- [ ] Keep note watcher/fallback behavior, but make failure messaging explicit if the helper did not create the note.
- [ ] Update docs with the MVP role semantics and examples for each mode.
- [ ] Test all four role commands in fresh Pi sessions.
- [ ] Follow-up TODO: investigate right-pane rendering/interaction bug when triggering a workflow while the left/captain pane is active.

## Verification

Manual tmux/Pi smoke tests:

1. `/cap-code -y -n .agent_notes/mvp_code.md <small docs change task>`
   - Gemma helper opens visibly.
   - Helper writes note.
   - Captain receives follow-up and begins captain-model implementation flow.
2. `/cap-spy -y -n .agent_notes/mvp_spy.md <research/summarize task>`
   - Helper writes research note.
   - Captain automatically produces the requested summary/artifact, or applies the requested repo change if the task asks for one.
3. `/cap-test -y -n .agent_notes/mvp_test.md <triage/fix task>`
   - Helper triages.
   - Captain automatically performs the requested test/fix objective.
4. `/cap-rev -y -n .agent_notes/mvp_review.md <review docs redundancy and cleanup task>`
   - Helper reviews.
   - Captain automatically performs the requested review/cleanup objective.
5. `/cap-code -y -p <small docs change>`
   - Captain pane enters Plannotator mode automatically after scout note.
   - Captain creates a plan under `plans/` and submits it via `plannotator_submit_plan` without extra chat confirmation.
   - Browser UI/default Plannotator flow handles approval, denial, feedback, and execution.
6. `/cap-code --no-scout -b cap <direct task>`
   - No new pane opens.
   - Direct captain prompt appears in the current pane.
7. From a helper pane, `/cap-code nested task` refuses via `LOCAL_CAPTAIN_CHILD=1`.
