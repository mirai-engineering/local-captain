# pi-subagents Influence

`pi-subagents` influenced several Local Captain design choices:

- child guards: helper sessions must know they are children and must not recursively spawn more helpers;
- result delivery: child completion should return a clear artifact or prompt to the parent/captain session;
- run manifests/status files: each helper run should have traceable prompt, session, result, and delivery paths;
- atomic handoff/dedupe: follow-up delivery should be claimed exactly once;
- compact UI: status widgets and clarify UIs are useful inspiration for future polish.

Local Captain intentionally stays different:

- helpers remain visible tmux panes so the human can watch the scout work;
- handoffs are markdown files under `.agent_notes/`;
- planning stays captain-owned and Plannotator-centric;
- implementation should follow visible plans, approval, diffs, tests, and review rather than hidden autonomous chains.
