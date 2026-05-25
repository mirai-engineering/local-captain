# Ollama Local Models for Local Captain

This workflow uses two local model presets:

- scout model: `ollama/gemma4:e4b-mlx`
- captain model: `ollama/qwen3.6:35b-a3b-coding-nvfp4`

## Gemma scout context

`ollama show gemma4:e4b-mlx --verbose` reports:

```text
parameters:      8.0B
quantization:    nvfp4
context length:  131072
capabilities:    completion, tools, thinking
```

Recommended Pi config for scout-gemma is deliberately below the advertised max:

```json
{
  "id": "gemma4:e4b-mlx",
  "name": "Gemma local scout",
  "input": ["text"],
  "reasoning": false,
  "contextWindow": 65536,
  "maxTokens": 4096
}
```

Why not use all 131k by default?

- scouts should gather facts and summarize, not produce giant outputs;
- lower context is usually faster and more stable;
- the captain should receive concise notes, not huge transcripts.

Use 131072 only if you have a concrete reason and the machine remains responsive.

## Example `~/.pi/agent/models.json`

```json
{
  "providers": {
    "ollama": {
      "api": "openai-completions",
      "apiKey": "ollama",
      "baseUrl": "http://127.0.0.1:11434/v1",
      "compat": {
        "supportsDeveloperRole": false,
        "supportsReasoningEffort": false,
        "maxTokensField": "max_tokens"
      },
      "models": [
        {
          "_launch": true,
          "id": "qwen3.6:35b-a3b-coding-nvfp4",
          "name": "Qwen 3.6 35B A3B Coding local",
          "input": ["text"],
          "reasoning": false,
          "contextWindow": 65536,
          "maxTokens": 8192
        },
        {
          "id": "gemma4:e4b-mlx",
          "name": "Gemma local scout",
          "input": ["text"],
          "reasoning": false,
          "contextWindow": 65536,
          "maxTokens": 4096
        }
      ]
    }
  }
}
```

## Environment presets

Add these to your shell startup file, e.g. `~/.zshrc`:

```sh
export LOCAL_CAPTAIN_SCOUT_MODEL='ollama/gemma4:e4b-mlx'
export LOCAL_CAPTAIN_CAPTAIN_MODEL='ollama/qwen3.6:35b-a3b-coding-nvfp4'
```

Restart tmux after changing environment variables:

```sh
tmux kill-session -t local-captain
tmux new -A -s local-captain
```

## Usage

Scout/captain routing is handled by the Pi/local-captain harness, not by Ollama itself. The harness selects the configured Pi model ID and also changes the role prompt, skill, helper-pane permissions, session log, and `.agent_notes/` output path. This higher-level trigger is why Gemma becomes a read-only scout instead of merely being a smaller completion model.

Only the captain pane should start helper panes. A spawned helper pane should complete its assigned note directly; if another helper is needed, it should ask the captain/user rather than spawning one itself.

Default scout-first yolo workflows:

```text
/cap-code Implement X after mapping the relevant code paths.
/cap-spy Research official docs for X.
/cap-test Read tmp/test_output.log and identify the first meaningful failure.
/cap-rev Review the current git diff.
```

Force scout model:

```text
/cap-spy -b scout Research Pi model configuration for Ollama.
```

Force captain model/direct mode:

```text
/cap-code --no-scout -b cap Implement the approved plan.
```

Use Plannotator/HITL mode after scouting:

```text
/cap-code -p Implement X after creating and submitting a reviewed plan.
```

Override exact model:

```text
/cap-rev -m ollama/qwen3.6:35b-a3b-coding-nvfp4 Review this complex diff.
```
