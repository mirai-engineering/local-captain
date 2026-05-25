# Reasoning Off, Plan Mode, and Agent Harnesses

This is a working brainstorm, not doctrine.

## Position

For this local-captain workflow, defaulting local scout/reviewer agents to `reasoning: false` is sensible.

The goal is not to pretend the model has no internal computation. The goal is to avoid paying for, waiting for, and trusting opaque extra deliberation when the harness can externalize the important parts:

1. gather facts,
2. write notes,
3. present a plan,
4. wait for human approval,
5. implement with visible diffs,
6. run tests,
7. review the final diff.

That structure is more valuable than asking every model to "think harder" in private.

## Your argument

> LLMs do not reason; they are probabilistic. Humans reason. Plan mode uses the harness more efficiently.

I mostly agree with the operational conclusion, with one semantic caveat.

LLMs can perform reasoning-like token transformations: chain steps, compare alternatives, decompose tasks, and catch contradictions. But they do not reason like an accountable engineer with ground truth, intent, ownership, and system-level responsibility. So the harness should not treat hidden model reasoning as a substitute for human review or explicit artifacts.

The useful framing:

- Humans own judgment and system design.
- The harness owns process discipline.
- The model owns draft generation, search, summarization, and mechanical implementation.

## Why `reasoning off` can be better in a harness

### 1. Visible artifacts beat hidden thought

A plan written to the screen or a markdown file can be reviewed, edited, rejected, and reused. Hidden reasoning cannot.

### 2. Smaller agents should not spend budget inventing strategy

The scout's job is not to architect the system. It should answer constrained questions:

- What files matter?
- What APIs/docs say what?
- What did tests fail on?
- What risks are visible in the diff?

That is reading and summarization. Reasoning-heavy generation can be wasteful there.

### 3. Harness checkpoints prevent compounded error

Autonomous coding can compound mistakes: flawed interpretation -> flawed plan -> flawed implementation -> flawed self-review. Plan mode inserts a stop point before code changes.

### 4. Reproducibility matters

Concise notes, commands, diffs, and tests are inspectable. Long hidden reasoning traces are not stable engineering artifacts.

## Counterargument: when reasoning can help

Reasoning-capable models can help when:

- debugging a tricky invariant,
- designing a migration path,
- reconciling conflicting requirements,
- understanding a complex stack trace,
- selecting among architectural tradeoffs.

But in this workflow, that should usually happen in the captain conversation with the human present, not in an unattended scout.

## Recommended policy

### Scout agents

Default:

```json
"reasoning": false
```

Use them for:

- repo mapping,
- docs/web research,
- test-log triage,
- dependency/API lookup,
- summarizing options.

Do not let scouts edit project code.

### Captain agent

Use the stronger model. It can use more context and more output. It should do implementation only after a visible plan or after the human explicitly says to proceed.

### Reviewer agent

A second-pass reviewer is valuable because it introduces independence. It should inspect the diff after implementation and produce concise findings, ideally without editing.

Reasoning can be off by default here too. If the review involves security or deep concurrency/state-machine logic, use a stronger model or explicit reasoning.

## Practical Local Captain shape

Best default:

- one captain pane,
- one scout pane when needed,
- optional reviewer pane after code changes,
- no swarm by default.

The scout pane is there for observability and token savings, not for autonomous parallel implementation.

## Final stance

For professional coding-agent usage, the winning pattern is not "more agents." It is:

```text
human intent -> scout facts -> human/captain plan -> captain implementation -> tests -> independent review
```

Use multiple agents only when they create separation of concerns or independent verification. Do not use them just because the tool can spawn panes.
