# med-db

This workspace is `med-db.masseater.dev`, a database of which songs were used in Niconico medleys and collaborations. The UI calls a video entry a medley; code, files and URLs keep `video` because each entry is a video with a video ID.

The data is the JSON files in `data/`, one file per entry, and `data/AGENTS.md` says how to edit them. The build reads them through the `catalogData` Vite plugin, renders every page, and deploys the pages as Workers static assets, so reading a page never runs the Worker. The Worker only answers plover's own endpoints. Read production logs by running the `worker-logs` task in the `task` workflow.

- The server queries read the data from `virtual:med-db/catalog`, which only the Worker bundle loads and only while prerendering. The browser never loads it: search and the pickup redraw read the per-list summaries (`virtual:med-db/videos`, `songs`, `people`), which load as separate chunks on first use.
- The pages embed the Niconico and YouTube players, and a document with Cross-Origin-Embedder-Policy refuses an embed that does not send the header itself, so the pages send the opener and resource policies but no embedder policy. A new origin for thumbnails or players goes in `EMBEDDED_VIDEO_SOURCES`.
- A list draws its first 100 rows and adds 100 more each time its end comes near the screen (`ListResults` with plover's `NearEnd`). The lists hold thousands of rows, and drawing them all at once took seconds of layout. Every new list of rows goes through it.
