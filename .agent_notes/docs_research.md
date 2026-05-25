# Docs Research for Local Captain Repo Approach

**Repo URL:** https://github.com/nicobailon/pi-subagents
**Task:** Evaluate between a "deterministic" repository built with `.ts` files vs. the current docs-based approach plus a `.ts` extension.

## Findings and Evaluation Summary
The codebase's documentation heavily emphasizes a structured, markdown-driven workflow orchestrated by the Pi agent harness roles (e.g., `scout-gemma`, `dev`). Coordination between agents, capturing context, and managing handoffs are primarily achieved through dedicated files within the `.agent_notes/` directory (e.g., `handoff_to_captain.md`, scout notes).

**Current Approach Analysis (Docs-Based + Skills):**
*   **Mechanism:** The system uses specific roles (`/cap-code`, `/cap-spy`, etc.) to drive agents, with the agent outputting context or plans into markdown notes intended for later consumption by the Captain pane.
*   **Strengths:** This design allows for flexible, multi-stage processes (Scout $\rightarrow$ Plan $\rightarrow$ Code) and keeps the system highly processable by the AI harness itself. The workflow is defined sequentially in the documentation.
*   **Weaknesses:** Reliance on markdown notes means that some constraints (like strong type safety or deterministic structure) are managed conceptually rather than enforced at runtime by a compilation step.

**Deterministic `.ts` Repo Analysis:**
The repository documentation does not detail an existing "deterministic" implementation using TypeScript (`.ts`). Any such refactoring would imply moving critical workflow stages—which currently rely on the output of generated markdown notes—into strongly typed files.
*   **Potential Benefits:** A move to a deterministic file structure (i.e., defining the state or task artifacts in `.ts` files) could introduce high levels of type safety, compile-time checks, and enforce strict contracts between system components (like API schemas).
*   **Risk:** Prematurely enforcing a strictly defined structure via `.ts` files risks breaking the current workflow dependency chain where agents are expected to produce and be guided by specific markdown artifacts.

## Conclusion
Based on the provided repository documentation (`README.md`), the existing **docs-based approach driven by Roles/Skills** is the established pattern for this project's local captain functionality. This method prioritizes a flexible, AI-agent-driven workflow using shared knowledge structures (markdown notes) over compile-time determinism. A shift to a deterministic `.ts` file structure would require significant architectural changes and risks disrupting the flow of information currently managed via specialized markdown artifacts within `.agent_notes/`.

**Recommendation:** Proceed with the structured, docs-based approach unless specific technical limitations or non-functional requirements are encountered that mandate stricter typing for domain objects.