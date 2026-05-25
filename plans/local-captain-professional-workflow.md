# Local Captain Professional Workflow Plan

## Context

We want to simplify the local-captain idea from a multi-agent swarm into a professional coding-agent workflow with **role-specific captains** and a shared **Gemma scout** for first-pass context gathering:

```text
human intent -> role captain request -> Gemma scout gathers context -> human/captain plan -> role captain executes/verifies -> optional independent review
```

The key shift is that extra agents should not act like autonomous developers. Instead, the extension should expose a small set of professional captain roles, for example:

- `dev` / development captain: implementation owner.
- `review` / code-review captain: independent diff reviewer.
- `test` / test captain: test/log triage and verification owner.
- `docs` / research captain: docs/API/web research owner.

Each role-specific captain uses the strong captain model when it must synthesize, decide, implement, or review. But whenever a role needs initial context from repository reading, docs lookup, web research, or log scanning, the workflow should default to a read-only `scout-gemma` phase first. The scout writes concise notes under `.agent_notes/`, and the captain role consumes those notes.

Local model facts discovered:

- `gemma4:e4b-mlx` advertises a max context length of `131072` tokens via `ollama show --verbose`.
- Recommended scout default is more conservative: `contextWindow: 65536`, `maxTokens: 4096`, `reasoning: false`.
- Qwen remains the stronger captain/cap model via `LOCAL_CAPTAIN_CAPTAIN_MODEL`.

## Approach

Keep the existing Pi/tmux extension, skills, and `.agent_notes/` handoff system, but change the extension's mental model from "spawn arbitrary scouts" to "run a professional role captain with scout-first context gathering":

1. Add role commands/aliases for the captain roles, e.g. `/cap dev`, `/cap review`, `/cap test`, `/cap docs`.
2. Make `scout-gemma` the default first-pass context gatherer for any role request that needs reading/research/log triage before captain synthesis.
3. Keep the strong captain model as the executor/synthesizer for role-specific captain work through `-b cap`/`LOCAL_CAPTAIN_CAPTAIN_MODEL`.
4. Preserve direct low-level scout commands for advanced/manual use, but document them as implementation details rather than the default UX.
5. Discourage multi-agent swarms in prompts, docs, and command wording.
6. Keep multiple panes possible, but document a normal limit of one active scout plus one role-captain/reviewer pane.
7. Make the layout/docs reflect the professional pattern: captain pane + visible scout/reviewer/captain-helper pane, not many autonomous workers.
8. Update the local model setup docs to include the Gemma/Qwen Ollama configuration and recommended context/output values.

## Files to modify

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
  - Add first-class role captain UX: `dev`, `review`, `test`, `docs` aliases/commands.
  - Implement a scout-first orchestration path for role requests: spawn/read from Gemma scout notes before role captain synthesis when context gathering is needed.
  - Update command descriptions and notifications to frame `/cap` as professional role-captain delegation, not generic agent spawning.
  - Consider role-aware warnings when spawning more than one active non-review scout.
  - Keep current pane close hint behavior.
- `.pi/AGENTS.md`
  - Tighten role policy: captain implements; scout researches; reviewer verifies diffs.
  - Add the recommended workflow sequence explicitly.
  - Clarify that multiple concurrent scouts are exceptional.
- `README.md`
  - Replace swarm-ish examples with the simplified professional workflow.
  - Add concrete commands for scout, implementation, test triage, and review.
  - Update model preset examples to Ollama provider IDs.
- `docs/local-captain-nvim-tutorial.md`
  - Align tmux pane explanation with captain + visible scout/reviewer usage.
- `docs/reasoning-off-and-agent-harnesses.md`
  - Keep as the philosophy doc; add the accepted policy as a concise operational section if needed.
- New doc, likely `docs/professional-local-captain-workflow.md`
  - Explain when multi-agent use is actually worth it.
  - Document the recommended default loop and anti-patterns.
- Optional new doc, likely `docs/ollama-local-models.md`
  - Show `~/.pi/agent/models.json` entries for Qwen and Gemma.
  - Mention Gemma max advertised context `131072`, recommended default `65536/4096`.

## Reuse

Existing code/assets to reuse:

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
  - `resolveBrainModel()` already maps `-b scout` and `-b cap` to environment variables.
  - `buildPrompt()` already enforces read-only scout behavior and `.agent_notes/` output.
  - `countLocalCaptainScoutPanes()` already limits scout/reviewer panes to 3.
  - `createCaptainLayout()` already creates captain/nvim/shell panes.
  - `spawnTmuxPane()` already targets the agent row and keeps panes visible.
- `.pi/skills/repo-scout/SKILL.md`
- `.pi/skills/docs-research/SKILL.md`
- `.pi/skills/test-triage/SKILL.md`
- `.pi/skills/diff-review/SKILL.md`
- `.pi/skills/handoff-to-captain/SKILL.md`
- `.agent_notes/templates/*.md`
- `docs/reasoning-off-and-agent-harnesses.md`

## Steps

- [ ] Update `.pi/AGENTS.md` with the accepted professional workflow, role-captain boundaries, and scout-first default.
- [ ] Update the extension role model:
  - `dev`: development captain for implementation planning/execution.
  - `review`: code-review captain for independent diff review.
  - `test`: test captain for test/log triage and verification.
  - `docs`: docs/research captain for API/doc/web research.
- [ ] Add a `scout-gemma` concept in code/prompt text: read-only, Gemma-backed, context-gathering only, writes notes under `.agent_notes/`.
- [ ] Make role-captain requests default to scout-first context gathering when appropriate, instead of requiring the user to manually remember `-b scout`.
- [ ] Preserve explicit overrides:
  - `-b scout` to force Gemma scout model.
  - `-b cap` to force the strong captain model.
  - `-m <model>` for exact model override.
  - an escape hatch such as `--no-scout` if the user already has context and wants direct captain work.
- [ ] Update command descriptions/messages so `/cap` reads as role-captain orchestration rather than generic pane spawning.
- [ ] Add role-aware warning behavior: allow review after implementation, but warn when spawning multiple exploratory scouts unless explicitly confirmed.
- [ ] Keep the hard safety limit at 3 helper panes unless we decide to lower it later.
- [ ] Update README quickstart to recommend:
  - `/cap dev ...` for implementation tasks; default starts with Gemma scout context if needed.
  - `/cap docs ...` for docs/web/API research; default uses Gemma scout first.
  - `/cap test ...` for test/log triage; default uses Gemma scout first.
  - `/cap review ...` after a diff; default uses independent review behavior.
- [ ] Add `docs/professional-local-captain-workflow.md` with the recommended loop, captain roles, scout-first behavior, good use cases, and anti-patterns.
- [ ] Add or update model docs with Ollama examples:
  - scout: `ollama/gemma4:e4b-mlx`, `reasoning: false`, `contextWindow: 65536`, `maxTokens: 4096`.
  - captain: `ollama/qwen3.6:35b-a3b-coding-nvfp4`, larger context/output.
- [ ] Link the new docs from README and the Neovim/tutorial doc.
- [ ] Smoke-check extension TypeScript import the same way as before using Pi's module path.

## Verification

Manual verification:

- [ ] Restart or reload Pi:
  ```text
  /reload
  ```
- [ ] Start a fresh tmux workspace:
  ```sh
  tmux new -A -s local-captain
  ```
- [ ] Start Pi and create layout:
  ```text
  /cap-start
  ```
- [ ] Run a role-captain task and confirm it defaults to scout-first context gathering:
  ```text
  /cap dev Implement a small README wording improvement after first mapping the relevant workflow docs.
  ```
- [ ] Confirm the scout phase uses `LOCAL_CAPTAIN_SCOUT_MODEL` / `ollama/gemma4:e4b-mlx` without requiring the user to manually pass `-b scout`.
- [ ] Confirm the role-captain phase uses `LOCAL_CAPTAIN_CAPTAIN_MODEL` / Qwen when captain synthesis or implementation is requested.
- [ ] Confirm the scout pane stays visible and read-only, then exits with the close hint.
- [ ] Run docs/test/review role examples:
  ```text
  /cap docs Research Pi model configuration and summarize the applicable setup.
  /cap test Read tmp/test_output.log and identify the first meaningful failure.
  /cap review Review the current git diff for bugs, broken docs, and workflow inconsistencies.
  ```
- [ ] Confirm role-generated notes are written only under `.agent_notes/` unless the main captain/user explicitly performs implementation.
- [ ] Confirm docs clearly discourage unattended multi-agent implementation.

Non-invasive checks:

- [ ] `git diff -- README.md .pi/AGENTS.md docs/ /Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
- [ ] TypeScript import smoke test with Pi's module path, as previously used.
