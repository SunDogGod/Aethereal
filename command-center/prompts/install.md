# Adding a worker for a project

For a Claude Code cloud session the owner has asked to set up (or replace) a
project's Command Center worker. Run it from an ordinary session with the owner
present: an unattended session is not allowed to start sessions.

You need the board address and the project's document (`projects/<slug>`).

1. `create_session`: `title` "CC · <project name> (worker)", `model` the
   project's `model` (or "sonnet"), `tags` ["command-center", "cc-worker"],
   `source_url` "https://github.com/<repo>" if the project has one, and `prompt`
   the worker instructions (`project-worker.tested.md`) with the board address,
   project name and slug filled in. Wait for it to answer READY.
2. `create_trigger`: `name` "CC start: <project name>", `persistent_session_id`
   the new session, no schedule, `initiation` "human_request", `prompt`
   "Wake-up from my Command Center board: take this project's next ready card,
   following your standing instructions."
3. `ArtifactData` `update` on `projects/<slug>`: `trigger_id`,
   `worker_session_id`, `worker_session_url`
   ("https://claude.ai/code/<session id>"), and clear `setup_note`.

To replace a worker (new instructions, a different model, a session grown too
large): delete the old trigger, then do steps 1 to 3 again. Cards and notes
live on the board and are not affected.

A worker can only push code if the Claude GitHub App has write access to the
repository.
