# med-db

This workspace is `med-db.masseater.dev`, a database of which songs and videos were used in Niconico medleys and collaborations.

The web pages are read-only. Data is written only through the remote MCP at `/mcp` with the owner's passkey. Read production logs by running the `worker-logs` task in the `task` workflow. The `import_sheet_parts` tool is the one write that reads from outside: it fills the part tables of videos that have none from the community song list, which gives no order, and never touches a video with parts. Searched tables have a `search_key` column that SQLite triggers in the migrations keep up to date (see `@masseater.dev/like-pattern`). When a searched column changes, recreate its triggers in a new migration.

Reading a page never runs a Worker, so a burst of visitors costs nothing and cannot stop the site.

- The hostname is the custom domain of the `Pages` R2 bucket. Each page is an HTML object with its own title and OGP tags, and the data is JSON under `/data/`. The zone stack in `apps/portfolio/alchemy.zone.ts` caches these paths at the edge for 60 seconds and rewrites `/` to `/index.html`. The zone stack in `apps/portfolio/alchemy.zone.ts` also adds the security headers of these pages and of `/app/*`. The pages embed the Niconico and YouTube players, and a document with Cross-Origin-Embedder-Policy refuses an embed that does not send the header itself, so the pages send the opener and resource policies but no embedder policy. The weekly ZAP run of this host ignores the embedder-policy alert in `.github/zap/med-db.tsv` for the same reason. A new origin for thumbnails or players needs an entry in the policy of that rule.
- `publicSiteBucket` creates the `Pages` bucket and the Worker tag that declares it public on purpose. The `Publisher` Worker carries the tag.
- Every page loads the same single-page app, a plain Vite build of `src/app/public/` (`vp build --mode public`), served as static assets under `/app/`.
- The plover app (`src/app/entry.server.ts`) serves only the paths in `WORKER_PATHS`: the MCP, the auth API, OAuth metadata, the admin pages and the MCP consent page. The admin and consent pages are Effect UI; the public app stays React with TanStack Router.
Writes reach the pages through a queue.

- Triggers on the catalog tables add the key of every changed video, song and person to `publish_queue`. A write through the MCP does nothing else.
- The `Publisher` Worker runs every minute. It takes up to 60 keys, direct edits first, renders them, queues the videos, songs and people that show them for a later run, rebuilds the lists and the home page once, writes only the objects whose SHA-256 changed, and deletes the keys it handled.
- The batch size keeps one run under D1's limit of 1,000 queries per invocation. A run that went over would fail before deleting its keys and fail again every minute, so raise the limit only after measuring the queries per key.
- Whenever the page template changes, the publisher queues every key again.
- The JSON shapes are the schemas in `src/entities/catalog/model/published.ts`, so a change to a query that breaks the shape fails the type check.
