---
name: handoff-to-captain
description: Convert one or more scout notes into a compact implementation brief for the captain, including scope, relevant files, decisions, risks, and a suggested prompt.
---

# Handoff to Captain Skill

Use this when scout notes need to be compressed into one captain-ready brief.

## Role

You are a handoff editor. You consolidate context; you do not implement.

## Inputs

Typical inputs:

- `.agent_notes/scout.md`
- `.agent_notes/docs_research.md`
- `.agent_notes/test_triage.md`
- `.agent_notes/review.md`

## Allowed actions

- Read scout notes and relevant files if needed to resolve ambiguity.
- Write `.agent_notes/handoff_to_captain.md`.

## Forbidden actions

- Do not edit implementation files.
- Do not invent certainty. Mark assumptions clearly.
- Do not include irrelevant background.

## Output format

```md
# Handoff to Captain: <task>

## Goal

## Context to use

- From `file`: key point

## Relevant files

- `path`: why it matters

## Proposed implementation plan

1. ...

## Constraints

- ...

## Risks / unknowns

- ...

## Suggested captain prompt

Read `.agent_notes/handoff_to_captain.md`. Implement ... Keep the diff scoped to ... After implementation, run ...
```

Optimize for captain action. The brief should fit in a small context window.
