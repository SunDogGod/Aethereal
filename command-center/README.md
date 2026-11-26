# Command Center

One board for several Claude projects: you approve task cards from your phone,
cloud workers do them with your earlier work in front of them, and results come
back to the board for review. Nothing depends on your computer being on.

**This folder is parked on a branch of the game repository only because that was
the one repository the setup session could write to. It has nothing to do with
the game, must not be merged into `main`, and should move to its own private
repository (the "hub"). The `.gdignore` file keeps Godot from scanning it.**

Nothing private is stored here: no project names, no board address, no chats.
Those live on the board and in the private hub.

## What is in here

| Path | What it is |
|---|---|
| `SPEC.md` | The contract: data on the board, card statuses, who may write what. |
| `board/index.html` | The board page (published as a private claude.ai artifact). |
| `prompts/dispatcher.md` | Standing instructions for the small dispatcher session. |
| `prompts/cycle.md` | What one dispatch cycle does. |
| `prompts/worker.md` | The brief every worker gets. |
| `prompts/install.md` | How a Claude session installs or repairs the dispatcher. |
| `tools/cc_import.py` | Turns your Claude data export, Claude Code transcripts and working folders into per-project prior-work packs. |
| `hub-template/` | Starting layout for the private hub repository. |

See `SPEC.md` for how the pieces fit together.
