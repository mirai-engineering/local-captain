# Agent Notes

This directory is the coordination layer for the local captain workflow.

## Contract

- Scouts write here.
- The captain reads here before implementing.
- Source code, configs, migrations, package files, and lockfiles are not scout outputs.
- Notes should be short, factual, and path-based.

## Standard notes

- `scout.md` — repo map and code-flow findings.
- `docs_research.md` — external/official docs summarized for this repo.
- `test_triage.md` — failing test/log diagnosis.
- `review.md` — read-only review of current git diff.
- `handoff_to_captain.md` — compressed implementation brief.

## Run directories

Scout-first `/cap-code`, `/cap-spy`, `/cap-test`, and `/cap-rev` runs create `.agent_notes/runs/<run-id>/` with the helper prompt, captain follow-up, session log path, wrapper script, status/result JSON, and delivery marker. See `docs/local-captain-lifecycle.md` for debugging failed handoffs.

## Templates

Templates live in `templates/`:

- `scout.md`
- `docs_research.md`
- `test_triage.md`
- `review.md`
- `handoff_to_captain.md`

Copy a template into this directory when starting a task, or ask a scout to write the final note directly.

## Good note style

Good:

- `src/foo.py` parses the request payload before validation.
- The first meaningful failure is `ModuleNotFoundError: ...`.
- Official docs say aliases replace this older registry pattern.

Avoid:

- "The backend is messy."
- "Probably fix all tests."
- Long copied documentation dumps.
