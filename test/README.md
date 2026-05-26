# Test Notes

Current smoke test:

```bash
npm run check
```

Manual MVP validation:

1. Reload Pi with the package installed.
2. Run `/cap-start` in a tmux session.
3. Run each workflow once: `/cap-code`, `/cap-spy`, `/cap-test`, `/cap-rev`.
4. Confirm there are no more than four tmux panes.
5. Confirm `.agent_notes/` and `.pi/` are present in `.gitignore`.
6. Confirm `/cap-status` reports current state.
