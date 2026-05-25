# Plan: Codify docs-first Local Captain architecture decision

## Context

The requested evaluation compares adopting a more deterministic TypeScript-file-heavy architecture inspired by `pi-subagents` against keeping this repo's current docs-based Local Captain approach plus the existing extension/runtime layer.

Findings from `.agent_notes/docs_research.md`, local docs, and the upstream `pi-subagents` README point to the same recommendation: keep Local Captain docs-first. `pi-subagents` is a packaged delegation system with runtime-enforced subagent contracts, async status, and reusable agents. This repo intentionally optimizes for a visible tmux + markdown handoff workflow where humans/captains own decisions and helpers produce inspectable notes under `.agent_notes/`.

## Approach

Document the architectural decision rather than converting the repo to a deterministic `.ts` structure. Add a concise decision record and cross-link it from the existing Local Captain docs so future work has a clear boundary:

- Keep workflow behavior expressed in `README.md`, `.pi/AGENTS.md`, `.pi/skills/**/SKILL.md`, and `docs/**`.
- Keep handoffs as markdown artifacts under `.agent_notes/`.
- Treat deterministic TypeScript as appropriate only for the installed extension/runtime implementation, not for turning this starter repo into a generated/configured agent framework.
- Borrow `pi-subagents` ideas selectively: child guards, exactly-once delivery, run manifests/status files, and clear result artifacts.

## Files to modify

- `docs/pi-subagents-influence.md` — expand from influence notes into the main comparison/decision page.
- `README.md` — add a short pointer in the “Main idea” or “Start here” section to the comparison/decision.
- Optional if needed: `docs/professional-local-captain-workflow.md` — add one sentence that the docs-first workflow is intentional, not a missing TypeScript schema layer.

## Reuse

- `.agent_notes/docs_research.md` — helper findings and recommendation to retain docs-based workflow.
- `docs/pi-subagents-influence.md` — existing comparison bullets and Local Captain differentiators.
- `docs/professional-local-captain-workflow.md` — established workflow model: human intent → scout → captain/yolo or Plannotator → verification → review.
- `docs/local-captain-lifecycle.md` — current deterministic runtime pieces: run directories, status/result files, stable-note polling, exactly-once delivery claim.
- `.pi/AGENTS.md` and `.pi/skills/*/SKILL.md` — existing role boundaries and markdown artifact contracts.

## Steps

- [ ] Update `docs/pi-subagents-influence.md` with a short “Architecture decision” section recommending docs-first plus runtime extension over a TypeScript-heavy repo layout.
- [ ] Add a compact comparison table covering determinism, auditability, flexibility, human review, type safety, and implementation risk.
- [ ] Add “When TypeScript is warranted” guidance: use TS for extension/runtime mechanics and schemas that are truly executable; avoid TS for prompts, skills, and handoff docs that humans/agents must read and revise.
- [ ] Cross-link the decision from `README.md` so new users find it before assuming the repo is missing generated `.ts` agent definitions.
- [ ] Optionally add a one-sentence cross-reference in `docs/professional-local-captain-workflow.md` if the README pointer is not enough.
- [ ] Review the diff for documentation-only changes and ensure no new runtime files, package files, or generated TypeScript scaffolding were added.

## Verification

- Run `git diff -- README.md docs/pi-subagents-influence.md docs/professional-local-captain-workflow.md` and confirm the change is documentation-only.
- Read the updated docs as a new user and verify they answer: “Should we convert this repo to deterministic `.ts` files?” with the recommended answer and rationale.
- Confirm all links point to existing local files and no commands/flags are changed.
