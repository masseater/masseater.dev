# med-db

This workspace is `med-db.masseater.dev`, a database of which songs were used in Niconico medleys and collaborations. The UI calls a video entry a medley; code, tables, URLs and MCP tools keep `video` because each row is a Niconico video with a video ID.

The web pages are read-only. Data is written only through the remote MCP at `/mcp` with the owner's passkey. Read production logs by running the `worker-logs` task in the `task` workflow. Searched tables have a `search_key` column that SQLite triggers in the migrations keep up to date (see `@masseater.dev/like-pattern`). When a searched column changes, recreate its triggers in a new migration.

Reading a page never runs a Worker, so a burst of visitors costs nothing and cannot stop the site.

- The pages embed the Niconico and YouTube players, and a document with Cross-Origin-Embedder-Policy refuses an embed that does not send the header itself, so the pages send the opener and resource policies but no embedder policy. A new origin for thumbnails or players goes in `EMBEDDED_VIDEO_SOURCES`.
- A new file in `public/` needs a route in `WORKER_PATHS`.
- `/assets/*` is served from the R2 bucket, not from the Worker's static assets, because published pages keep pointing at the hashed CSS and JS of the deploy they were rendered with for hours after the next deploy, and static assets keep only the current deploy. The `Publisher` copies the shell's assets and the fonts its CSS reads into the bucket and never deletes them.
- A list draws its first 100 rows and adds 100 more each time its end comes near the screen (`ListResults` with plover's `NearEnd`). The lists hold thousands of rows, and drawing them all at once took seconds of layout. Every new list of rows goes through it.
- Login is passkey only (`@better-auth/passkey`), with no email or password. Build `createAuth()` per request, because better-auth builds its context once per isolate behind a shared promise and a disconnected first request leaves every later one waiting forever. Open general registration only in stages (edit history, external IDs, write limits) and keep the site closed to search engines.
- The batch size of the `Publisher` Worker keeps one run under D1's limit of 1,000 queries per invocation. A run that went over would fail before deleting its keys and fail again every minute, so raise the limit only after measuring the queries per key.
