# Command Center

One board for several Claude projects. You add or approve task cards from your
phone, each project's standing cloud worker does them with your earlier work in
front of it, and results come back to the board for review. Nothing depends on
your computer being on.

## The pieces

| Piece | What it is |
|---|---|
| Board | A private claude.ai artifact page with a small database (`board/index.html`). |
| Worker | One standing Claude Code cloud session per project, with that project's repository checked out (or none). |
| Wake-up | One scheduled task per project, with no schedule, bound to that worker. The board's Start buttons fire it. Typing any message into the worker session does the same. |
| Notes | Hand-offs and summaries you paste into a project on the board. The worker reads them. |

There is no central dispatcher. An unattended session is not allowed to start
other sessions, so each project keeps its own worker instead.

## Data on the board

- `projects/<slug>`: name, status, repo, goal, guardrails, state, autonomy,
  model, trigger_id, worker_session_url, notes_count, setup_note.
- `projects/<slug>/notes/<id>`: title, text.
- `cards/<id>`: project, title, brief, kind (task, digest, plan), status,
  priority, result, question, reply, links, branch, history.
- `meta/config`: paused. `log/<date>`: entries.

Card status: proposed, ready, working, needs-you, done, blocked, archived.
Nothing runs that the owner did not write or approve: workers create only
`proposed` cards.

## Files

| Path | What it is |
|---|---|
| `prompts/project-worker.tested.md` | Worker instructions proven end to end. Use this one. |
| `prompts/project-worker.md` | A cheaper variant that hands each card to a fresh helper. Not yet run end to end. |
| `prompts/install.md` | How a Claude session adds a worker for a project. |
| `tools/make_worker_prompt.py` | Fills the worker instructions for one project. |

Nothing private is stored in these files. Project names, the board address and
your notes live only on the board.
