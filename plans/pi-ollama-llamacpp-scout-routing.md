# Plan: Pi + Ollama/llama.cpp Scout Routing

## Context

The current local-captain tmux extension can spawn helper Pi panes. A spawned scout pane recursively used `spawn_local_captain_agent`, creating extra panes. The desired near-term UX is still simple: main dev/captain on the left and a scout/helper on the right, without grandchildren.

The user also asked whether the scout/captain split could instead be pushed lower into local inference config, inspired by llama.cpp speculative decoding setups where a large model uses a smaller draft model.

Initial findings:

- The extension is in `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`.
- Spawned panes run a separate `pi` process with `--session .agent_notes/sessions/<role>-<timestamp>.jsonl`.
- Pi model routing is already documented for Ollama in `docs/ollama-local-models.md` using `~/.pi/agent/models.json`, `LOCAL_CAPTAIN_SCOUT_MODEL`, and `LOCAL_CAPTAIN_CAPTAIN_MODEL`.
- Pi's installed docs at `/Users/brunocopa/.pi/agent/npm/node_modules/@earendil-works/pi-coding-agent/docs/models.md` confirm that Pi can use OpenAI-compatible local providers with `api: "openai-completions"`, `baseUrl`, `apiKey`, model IDs, and provider/model `compat` flags.
- The same Pi docs call out the important local-provider gotchas: set `compat.supportsDeveloperRole: false` when the server does not understand OpenAI's `developer` role, and set `compat.supportsReasoningEffort: false` when the server rejects `reasoning_effort`.
- llama.cpp server docs expose OpenAI-compatible routes and speculative decoding flags such as `--spec-draft-model`, `--hf-repo-draft`, and `--spec-type`.
- The user-provided llama.cpp pattern is compatible with Pi at the provider level: run `llama-server ... --port 8080`, then configure a `llamacpp-local` provider with `baseUrl: "http://localhost:8080/v1"` and `api: "openai-completions"`.
- Ollama API docs expose model selection/options through `/api/generate` and OpenAI-compatible `/v1` usage, but the public docs found so far do not show an equivalent configurable speculative-draft model option.

## Approach

Recommended approach:

1. Fix the recursive pane bug at the Pi/tmux harness layer using child-session guards.
2. Keep scout selection as a **higher-level harness decision**, not a lower-level inference-server decision. The best trigger for "use Gemma as scout" is still the captain/main Pi calling `/cap ...` or `spawn_local_captain_agent`, because that is where we can also change skill, prompt, permissions, note path, tmux pane, and session log.
3. Keep Ollama as the default provider for now, because the existing Pi setup already supports separate scout and captain model IDs with little operational complexity.
4. Do not implement llama.cpp provider switching now. Add only a short note to the main `README.md` so we remember that Pi can also target llama.cpp's OpenAI-compatible server later.
5. Treat llama.cpp speculative decoding as a separate inference optimization for a single model endpoint. It may speed the captain endpoint by using a draft model, but it does not replace the scout workflow because it cannot choose read-only tools, write `.agent_notes/scout.md`, or produce an independent scout handoff.

## Files to modify

Likely implementation files:

- `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts`
- `.pi/AGENTS.md`
- `README.md`
- `docs/ollama-local-models.md` if the model-routing note belongs with the existing local model docs

## Reuse

Existing code/utilities to reuse:

- `buildPiCommand()` in `/Users/brunocopa/.pi/agent/extensions/local-captain-tmux.ts` already centralizes the helper Pi command.
- `buildPrompt()` in the same file already centralizes spawned role prompts.
- `resolveBrainModel()` already maps scout/captain brain selection to `LOCAL_CAPTAIN_SCOUT_MODEL` and `LOCAL_CAPTAIN_CAPTAIN_MODEL`.
- `docs/ollama-local-models.md` already documents Pi's Ollama provider config.
- `/Users/brunocopa/.pi/agent/npm/node_modules/@earendil-works/pi-coding-agent/docs/models.md` provides the authoritative Pi custom-provider fields, including `openai-completions`, `baseUrl`, model `id`, `reasoning`, `contextWindow`, `maxTokens`, and `compat`.

## Steps

- [ ] Add a `LOCAL_CAPTAIN_CHILD=1` environment marker to spawned helper Pi commands.
- [ ] In the extension, detect `process.env.LOCAL_CAPTAIN_CHILD === "1"`.
- [ ] In child/helper mode, make `spawn_local_captain_agent`, `/cap`, and `/spawn-local-captain` unable to spawn panes. Prefer registering clear refusal handlers so accidental tool/command attempts explain that only the captain pane may start helpers.
- [ ] Update `buildPrompt()` so spawned helpers are explicitly told they are already inside the helper pane, must not call spawn tools or `/cap`, and should ask the captain/user for a new helper only if one is truly needed.
- [ ] Keep the existing max-helper-pane behavior unchanged for now; do not implement pane reuse/limits beyond the recursive-child guard.
- [ ] Update docs to clarify: scout/captain model routing is done by Pi model IDs and env vars, with the captain pane as the only place that may trigger helper panes.
- [ ] Add a "higher-level vs lower-level scout trigger" note: use the local-captain harness to trigger Gemma as scout because the scout role requires prompt/skill/tool-permission/note-path changes, not just a smaller model.
- [ ] Add a brief note to the main `README.md` under model presets/local inference: Pi can also target a llama.cpp OpenAI-compatible server (`llama-server ... --port 8080`, `baseUrl: "http://localhost:8080/v1"`, `api: "openai-completions"`) if we later want more runtime control, but this is not part of the current implementation.
- [ ] In that README note, mention the likely compatibility flags for local OpenAI-compatible servers: `supportsDeveloperRole: false` and `supportsReasoningEffort: false` when needed.
- [ ] In that README note, mention that llama.cpp speculative decoding is server-side acceleration, not the mechanism for deciding when to use Gemma as scout.

## Verification

- [ ] Start tmux and Pi normally.
- [ ] Run a scout task, e.g. `/cap dev Map the files involved in local-captain tmux pane spawning and write concise notes.`
- [ ] Confirm exactly one helper pane opens.
- [ ] Confirm the helper pane writes `.agent_notes/scout.md` or the selected note path instead of spawning another pane.
- [ ] In the helper pane, attempt to request another spawn and confirm it is refused with a clear message that only the captain pane may start helpers.
- [ ] Confirm normal main-pane `/cap ...` still works.
- [ ] Confirm `-b scout`, `-b cap`, and `-m <model>` still route to the expected Ollama model IDs.
- [ ] Confirm the README note is accurate but does not imply llama.cpp is required or being implemented now.
