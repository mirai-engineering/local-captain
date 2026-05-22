# Local Captain Rules

This project uses an asymmetric local-agent workflow.

## Roles

### Captain / implementer

The captain is the only role that should edit source code, configs, migrations, lockfiles, or project documentation outside `.agent_notes/` unless explicitly delegated.

Default model: the stronger coding model, e.g. Qwen.

Captain responsibilities:

- read relevant `.agent_notes/` handoffs before implementation;
- state which scout findings were used;
- make final architecture and implementation decisions;
- keep diffs minimal and scoped;
- run or request tests when appropriate;
- do the final review before commit.

### Scout / explorer / reviewer

Scouts are lightweight helper agents. They are not second developers.

Default model: the lighter exploration model, e.g. Gemma.

Scouts may:

- read repository files;
- inspect logs and command output;
- research external docs when tools are available;
- map code paths and data flows;
- review git diffs;
- write notes only under `.agent_notes/`.

Scouts must not:

- edit source code;
- change `.pi/` configuration unless asked by the captain/user;
- change package manifests or lockfiles;
- run destructive commands;
- create migrations;
- commit, push, or rewrite git history.

## Coordination contract

Use file-based handoffs. Do not rely on agents talking freely.

Recommended files:

- `.agent_notes/scout.md`
- `.agent_notes/docs_research.md`
- `.agent_notes/test_triage.md`
- `.agent_notes/review.md`
- `.agent_notes/handoff_to_captain.md`

Every scout note should include:

1. task scope;
2. files or docs inspected;
3. findings;
4. uncertainty / risks;
5. suggested next action for the captain.

## When to spawn extra agents

Spawn another tmux/Pi pane only if the job is clearly independent:

- one scout maps repo code while another researches official docs;
- one scout triages failing tests while the captain keeps implementation context;
- one review scout checks the final diff before commit.

Do not spawn agents just to make the workflow look multi-agent.

## Safety defaults

- If a scout needs to edit outside `.agent_notes/`, stop and ask the user/captain.
- If a task involves secrets, credentials, destructive shell commands, or git history rewriting, stop and ask.
- Prefer small notes and explicit file paths over broad summaries.
