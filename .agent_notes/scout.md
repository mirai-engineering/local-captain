# Scout Note: UI Panel Limit Constraint (Efficiency Enhancement)

**Scope:** Frontend/UI Structure Management after `/cap-start` invocation.
**Status:** Proposed feature constraint, awaiting implementation review.
**Context:** The current design allows for complex multi-panel setups which can lead to decreased focus and inefficiency during agent workflows.
**Decision/Requirement:** Impose a maximum limit of 4 panels post-`/cap-start`.

**Details of the Constraint:**
1.  The primary session layout shall consist of: (Top Row) Terminal + nvim; (Bottom Section) Primary Pi panel area.
2.  Panel count will be strictly limited to four in total, facilitating a managed 2x2 grid structure where applicable.
3.A critical constraint is the prevention of multiple simultaneous sub-panels being active following any successful Gemma trigger from the main session. This ensures process isolation and maintains focused interactivity within the dedicated Pi view.

**Files/Areas impacted:** UI/WindowManager, AgentController logic.