# Neovim Git Graph Setup

I installed a VS Code-like Git graph workflow in your Neovim config.

## What changed

Changed files in your Neovim config:

- `~/.config/nvim/init.lua`
  - Enabled Kickstart's custom plugin import:
    - `{ import = 'custom.plugins' }`
- `~/.config/nvim/lua/custom/plugins/init.lua`
  - Added `isakbm/gitgraph.nvim` for a visual commit graph.
  - Added `sindrets/diffview.nvim` so selecting commits can open a diff view.

Installed/locked plugins through Lazy.nvim:

- `gitgraph.nvim`
- `diffview.nvim`

I ran:

```sh
nvim --headless '+Lazy! sync' +qa
```

and verified Neovim can load `gitgraph` headlessly.

## How to use

Open Neovim in a git repo:

```sh
nvim .
```

Then use these normal-mode keymaps:

| Key | Action |
| --- | --- |
| `<space>gg` | Open the Git graph for all branches |
| `<space>gd` | Open Diffview for current changes |
| `<space>gq` | Close Diffview |

Your leader key is `<space>`, so `<leader>gg` means:

```text
press Space, then g, then g
```

## Git graph behavior

When the graph is open:

- Move with normal Vim navigation: `j`, `k`, arrows, search, etc.
- Press `Enter` on a commit to open that commit in Diffview.
- Select a range in visual mode, then press `Enter` to diff that range.

## Useful companion commands

Inside Neovim:

```vim
:Lazy
```

opens the Lazy plugin manager.

```vim
:DiffviewOpen
```

opens the current working-tree diff.

```vim
:DiffviewClose
```

closes Diffview.

## Why this choice

The tutorial recommended a VS Code-like git graph. I chose `gitgraph.nvim` because it is a direct Neovim Git graph plugin, and paired it with `diffview.nvim` because that gives a clean visual diff when you select commits.

This keeps Git history browsing inside Neovim while still allowing you to use the shell pane for regular `git status`, `git push`, and test commands.
