# Plan: README documentation philosophy cross-reference

## Goal

Make a harmless documentation-only update that reflects the Local Captain documentation philosophy discovered from `README.md` and `docs/reasoning-off-and-agent-harnesses.md`.

## Proposed change

- Edit `README.md` only.
- In the `## Main idea` section, after the sentence `Do **not** use this as an unattended multi-agent swarm.`, add one short paragraph that:
  - states that the workflow favors visible artifacts and human checkpoints over hidden model deliberation;
  - links to `docs/reasoning-off-and-agent-harnesses.md` for the longer rationale.

## Non-goals

- Do not change commands, flags, role definitions, examples, or model configuration.
- Do not edit `docs/reasoning-off-and-agent-harnesses.md`; it already contains the supporting rationale.
- Do not introduce new dependencies, tests, or generated files beyond this plan and the scout note.

## Implementation steps after approval

1. Use a minimal text replacement in `README.md` around the `## Main idea` intro.
2. Review the diff to ensure only the intended README paragraph changed.
3. Run no automated tests because this is markdown-only; optionally run `git diff -- README.md` as verification.

## Expected diff shape

```diff
 ## Main idea
 
 Do **not** use this as an unattended multi-agent swarm.
+
+This workflow favors visible artifacts and human checkpoints over hidden model deliberation; see `docs/reasoning-off-and-agent-harnesses.md` for the rationale behind plan mode and constrained scouts.
 
 Default professional loop:
```

## Risk

Low. The change is documentation-only and cross-references an existing doc.
