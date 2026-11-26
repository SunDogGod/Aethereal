# Command Center: the contract

This file is the single source of truth for the board's data and for what each
kind of session may do. The board page, the dispatch cycle and the worker brief
all follow it. Change it here first, then change the others to match.

## The pieces

| Piece | What it is | Runs where |
|---|---|---|
| Board | A private claude.ai artifact page with a small database. The owner's window: what needs them, what is running, what is done. | claude.ai (phone or desktop) |
| Dispatcher | A small standing Claude Code cloud session. Each time it is woken it starts one fresh **cycle** session and stops. | Anthropic cloud |
| Wake-up | A cloud scheduled task bound to the dispatcher (every 3 hours), plus the board's "Start now" button, which fires the same task. | Anthropic cloud |
| Cycle | One fresh session per wake-up. Reads the board, reconciles finished workers, starts a worker per ready card. Follows `prompts/cycle.md`. | Anthropic cloud |
| Worker | One fresh session per card, with that project's repository checked out. Does the card, pushes its work, writes its result on the card. Brief built from `prompts/worker.md`. | Anthropic cloud |
| Hub | One private GitHub repository that holds every project's prior-work pack (`projects/<slug>/context/`), its `STATE.md`, and the outputs of projects that have no repository of their own. | GitHub |

Nothing depends on the owner's computer being on.

Why a standing dispatcher instead of a plain scheduled task: a scheduled task
created from a session runs without the session tools, so it can write the board
but cannot start workers. A session started by another session has them. The
dispatcher exists only to hold those tools; it does no thinking of its own.

## Database

Paths are `collection/document`. All writes pin the version read (`if_version`).
Only the owner (and sessions acting as the owner) can read or write.

### `projects/<slug>`

| Field | Type | Meaning |
|---|---|---|
| `slug` | string | Lowercase letters, digits, hyphens. Same as the document id. |
| `name` | string | Display name. |
| `status` | `active` \| `paused` | Paused projects are never started. |
| `repo` | string | `owner/name` on GitHub where the work happens. Empty = no repository of its own (work goes to the hub, or the card runs with no files). |
| `delivery` | `branch` \| `main` | `branch`: a worker pushes its own `claude/...` branch for review (code). `main`: a worker pushes straight to the default branch (documents). |
| `context_path` | string | Folder, inside the hub, holding this project's prior-work pack. Normally `projects/<slug>/context`. Empty = none yet. |
| `goal` | string | What the project is for, in the owner's words. |
| `guardrails` | string | The owner's rules for this project. Binding on every worker. |
| `state` | string | Where things stand now, kept current by workers (at most 1200 characters). |
| `autonomy` | `manual` \| `propose` | `propose`: when the project runs dry the dispatcher adds a planning card, whose suggestions wait for approval. |
| `model` | string | `""`, `haiku`, `sonnet` or `opus`. Model family for this project's workers. Empty = account default. |
| `max_parallel` | number | Workers allowed at once on this project. Default 1. |
| `setup_note` | string | What is still missing before workers can read this project's earlier work. Empty when ready. |
| `order` | number | Sort order on the board. |
| `created_at`, `updated_at` | ISO 8601 UTC | |

### `cards/<id>`

Ids look like `c-<time in base 36>-<4 random characters>`.

| Field | Type | Meaning |
|---|---|---|
| `id` | string | Same as the document id. |
| `project` | string | Project slug. |
| `title` | string | Short name of the task. |
| `brief` | string | What done looks like. Written or approved by the owner. |
| `kind` | `task` \| `digest` \| `plan` | `digest`: read a prior-work pack and write the project's `STATE.md`. `plan`: propose next cards. |
| `status` | see below | |
| `priority` | 1 \| 2 \| 3 | 1 is highest. |
| `created_by` | `you` \| `planner` \| `dispatcher` | |
| `created_at`, `updated_at`, `started_at`, `finished_at` | ISO 8601 UTC | |
| `session_id`, `session_url` | string | The worker session for the current attempt. |
| `attempts` | number | Times a worker was started on this card. |
| `result` | string | The worker's report (at most 1500 characters): what was done, where it is, what to check, what would come next. |
| `links` | `[{label, url}]` | `https://` links only: branch, compare view, files. |
| `branch` | string | Branch holding the work, if any. |
| `question` | string | What the worker needs from the owner. |
| `reply` | string | The owner's answer or feedback. |
| `history` | `[{at, by, event, note}]` | Last 20 events. `by` is `you`, `dispatcher`, `worker` or `planner`. |

### Card status

```
proposed --approve--> ready --dispatcher--> working --worker--> needs-you --accept--> done
    |                   ^                      |                   |
    '--dismiss--> archived                     '--fails--> blocked '--reply--> ready
```

| Status | Meaning | Who sets it |
|---|---|---|
| `proposed` | Suggested by the planner. Never runs until approved. | planner |
| `ready` | Approved. The next cycle starts it. | owner (board), or dispatcher for retries and planning cards |
| `working` | A worker session is on it. | dispatcher |
| `needs-you` | Finished and waiting for review, or the worker asked a question. | worker, or dispatcher when a worker ended without reporting |
| `done` | Accepted. | owner |
| `blocked` | Could not run or failed twice. Shows the reason. | dispatcher |
| `archived` | Hidden. | owner |

Rule that keeps this safe: **nothing runs that the owner did not write or
approve.** Workers and the planner can create only `proposed` cards. The one
exception is the dispatcher's own planning card (`kind: plan`), whose only
output is more `proposed` cards.

### `meta/config`

| Field | Default | Meaning |
|---|---|---|
| `paused` | `false` | Stops all dispatching. |
| `max_workers` | 2 | Workers running at once, all projects together. |
| `daily_cap` | 12 | Workers started per UTC day. |
| `max_hours` | 6 | A worker running longer than this is flagged. |
| `kit_repo`, `kit_ref`, `kit_path` | | Where the cycle finds `prompts/` (repository, branch, folder). |
| `hub_repo` | `""` | `owner/name` of the private hub. Empty until it exists. |
| `dispatch_model` | `sonnet` | Model family for cycle sessions. |
| `trigger_id` | | The wake-up scheduled task. The board's "Start now" fires it. |
| `dispatcher_session_id` | | The standing dispatcher session. |

### `meta/status`

Written by each cycle: `last_run_at`, `note` (one line), `working` (count),
`day` (UTC date), `started_today` (count).

### `log/<YYYY-MM-DD>`

`{entries: [{at, by, msg}]}`, newest last, at most 100 per day.

## Who may write what

| Session | Cards | Projects | Meta, log |
|---|---|---|---|
| Board (owner) | everything | everything | `meta/config` |
| Cycle | status, session fields, attempts, history; creates planning cards | nothing | `meta/status`, `log/*` |
| Worker | its own card only; creates `proposed` cards only when its card is `kind: plan` | `state` of its own project | nothing |

## What "reads from the work I've already done" means here

Each project has a prior-work pack in the hub: earlier Claude chats and project
documents (from the Claude data export), Claude Code transcripts, and copies of
working folders, all as plain Markdown with an `INDEX.md`. `tools/cc_import.py`
builds the packs. A `digest` card turns a pack into `STATE.md`: what the project
is, what is done, what was decided and why, what is open, what comes next.

Every worker brief carries the project's `goal`, `state` and `guardrails`, and
tells the worker where the pack is. Workers read `STATE.md` first and search the
pack before redoing anything.
