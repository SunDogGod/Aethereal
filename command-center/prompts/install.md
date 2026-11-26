# Installing or reinstalling the dispatcher

For a Claude Code session the owner has asked to set up (or repair) the Command
Center dispatcher. It takes three calls. Run it from an ordinary Claude Code
cloud session: that kind of session has the session tools the dispatcher needs.

You need the board address (the owner's "Command Center" artifact).

## 1. Create the standing dispatcher session

`create_session` with:

- `title`: "Command Center dispatcher"
- `model`: "haiku" (it only relays; the cycle it starts does the thinking)
- `tags`: ["command-center", "cc-dispatcher"]
- `prompt`: the text of `dispatcher.md` below its line, with `{{board_url}}`
  replaced by the board address
- no `source_url`

Wait for it to answer READY (`list_events` with `kinds: ["result"]`).

## 2. Create the wake-up scheduled task

`create_trigger` with:

- `name`: "Command Center dispatch"
- `cron_expression`: "0 */3 * * *" (every three hours, anchored to now)
- `persistent_session_id`: the dispatcher session's id
- `prompt`: "Wake-up: start one dispatch cycle now, following your standing instructions."
- `initiation`: "human_request"

Do not pass `create_new_session_on_fire`: a fresh scheduled session has no
session tools and cannot start workers. That is the whole reason the standing
session exists.

## 3. Record both ids on the board

`ArtifactData` `update` on `meta/config` (or `set` if it does not exist):
`trigger_id`, `dispatcher_session_id`, `kit_repo`, `kit_ref`, `updated_at`.
The board's "Start now" button fires `trigger_id`.

## Repairing

Signs the dispatcher is gone: the board says it has not run for more than a few
hours, or "Start now" reports an error. Delete the old scheduled task
(`delete_trigger`), then run steps 1 to 3 again. Cards are not affected: they
live on the board, not in the dispatcher.

## Moving the kit to the private hub

When the hub repository exists and holds this folder, set `kit_repo` to the hub
and `kit_ref` to its default branch in `meta/config`. Nothing else changes; the
dispatcher reads those two settings on every wake-up.
