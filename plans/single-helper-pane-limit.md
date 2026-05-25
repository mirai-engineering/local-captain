# Plan: Enforce a single helper pane and four-pane Local Captain layout

## Context

The current scout-first workflow opens a visible Gemma/helper pane for each `/cap-code`, `/cap-spy`, `/cap-test`, or `/cap-rev` run. That is observable, but repeated captain requests can create extra panes and drift away from the desired focused cockpit.

Desired UX after `/cap-start`:

```text
┌──────────────┬──────────────┐
│ shell/tests  │ nvim         │
├──────────────┼──────────────┤
│ captain Pi   │ helper Gemma │
└──────────────┴──────────────┘
```

Before the first scout-first captain command, the bottom row can be one large captain Pi pane. When a scout/helper is needed, Local Captain should split that bottom area once, producing the 2x2 grid. After that, it should reuse the existing helper pane instead of creating additional panes. The goal is efficiency and focus: no more than one active sub-pane/helper pane, and no more than four panes in the normal `/cap-start` workspace.

## Approach

Implement this as a runtime pane-management constraint in the Local Captain extension, then update the docs to make the new UX explicit.

Recommended behavior:

1. `/cap-start` creates/normalizes the base layout: shell/tests + nvim on top, captain Pi on bottom.
2. The first scout-first `/cap-*` command creates exactly one helper pane beside the captain pane, yielding the 2x2 grid.
3. Later scout-first `/cap-*` commands reuse the existing Local Captain helper pane when it is idle.
4. If the helper pane is still busy, do not spawn a fifth pane. Show a clear message telling the user to wait, use `--no-scout`, or manually close/clear the helper pane.
5. Keep a run directory per helper task under `.agent_notes/runs/<run-id>/`; pane reuse should not mean run artifact reuse.
6. Keep child guards: commands started inside the helper pane must still refuse `/cap-*` and `spawn_local_captain_agent`.

This preserves exactly-once delivery/run artifacts while constraining the UI to one reusable helper pane.

## Files to modify

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts` — runtime implementation of `/cap-start`, helper-pane discovery/reuse, busy checks, and split behavior.
- `README.md` — document the four-pane target layout and single-helper rule.
- `docs/professional-local-captain-workflow.md` — replace “multiple helper panes are allowed” guidance with the new single-helper-pane rule.
- `docs/local-captain-nvim-tutorial.md` — update the cockpit diagram and helper-pane workflow.
- `docs/local-captain-lifecycle.md` — explain pane reuse versus per-run `.agent_notes/runs/<run-id>/` artifacts.
- `.pi/AGENTS.md` — tighten separation-of-concerns language if needed.

## Reuse

- Existing run lifecycle in `docs/local-captain-lifecycle.md`: run directory, manifest/status/result files, stable-note polling, and exactly-once delivery should remain per run.
- Existing child guard in `.pi/AGENTS.md` and the extension’s `LOCAL_CAPTAIN_CHILD=1` behavior: helper panes cannot recursively spawn more helpers.
- Existing role commands and model routing documented in `README.md`: `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`, `--no-scout`, `-p/--plannotator`, and brain/model flags stay the same.
- Existing pane philosophy in `docs/professional-local-captain-workflow.md` and `docs/reasoning-off-and-agent-harnesses.md`: visible artifacts, not multi-agent swarm behavior.

## Steps

- [ ] Add a stable way to identify Local Captain panes, preferably tmux pane titles/environment markers such as `local-captain:captain` and `local-captain:helper`, rather than relying on position alone.
- [ ] Update `/cap-start` so it aims for the desired layout: top-left shell/tests, top-right Neovim, bottom captain Pi; avoid creating duplicate panes when rerun in an existing Local Captain session.
- [ ] Change helper spawning to call a `findOrCreateHelperPane()`-style helper:
  - find an existing Local Captain helper pane in the current tmux window/session;
  - check whether it is idle/available;
  - if available, send the new helper command/prompt there;
  - if missing, split the bottom captain area once to create it;
  - if busy, refuse to create another pane and print the wait/`--no-scout` guidance.
- [ ] Keep each `/cap-*` run’s artifacts isolated by continuing to create a fresh `.agent_notes/runs/<run-id>/` and note/follow-up files even when the tmux pane is reused.
- [ ] Preserve exactly-once follow-up delivery to the originating captain pane for every run.
- [ ] Remove or deprecate docs/options that imply arbitrary helper pane fanout. If `-v/--vertical` and `-h/--horizontal` remain, redefine them narrowly as the initial helper split preference, not permission to create more panes.
- [ ] Update documentation diagrams and wording to state: one captain pane, one reusable helper pane, one Neovim pane, one shell/tests pane.
- [ ] Add failure/edge-case messaging for: no tmux session, helper pane busy, helper pane closed manually, stale helper process, and user attempting `/cap-*` from the helper pane.

## Verification

- Run `/cap-start` in a fresh tmux session and confirm the base layout is shell/tests + nvim on top with one large captain Pi pane below.
- Run one scout-first command such as `/cap-spy Map this repo briefly.` and confirm exactly one helper pane appears, yielding a 2x2 grid.
- Run a second scout-first command after the first completes and confirm the existing helper pane is reused; no fifth pane appears.
- Trigger a second scout-first command while the helper is still running and confirm Local Captain refuses or queues according to the implemented policy, but does not create another pane.
- Run `/cap-code --no-scout ...` and confirm it stays in the current captain pane and does not use/create the helper pane.
- In the helper pane, try `/cap-code nested task` and confirm the child guard refuses it.
- Inspect `.agent_notes/runs/` and confirm each run still has its own manifest/status/result/follow-up artifacts even when sharing the helper pane.
- Review `README.md` and docs to confirm they no longer recommend more than one helper pane for the standard workflow.
