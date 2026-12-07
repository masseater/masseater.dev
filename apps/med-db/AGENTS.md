# med-db

This workspace is `med-db.masseater.dev`, a database of which songs were used in Niconico medleys and collaborations. The UI calls a video entry a medley; code, files and URLs keep `video` because each entry is a video with a video ID.

The data is the JSON files in `data/`, one file per entry; the last part of this file says how to edit them. The build reads them through the `catalogData` Vite plugin, renders every page, and deploys the pages as Workers static assets, so reading a page never runs the Worker. The Worker only answers plover's own endpoints. Read production logs by running the `worker-logs` task in the `task` workflow.

- The server queries read the data from `virtual:med-db/catalog`, which only the Worker bundle loads and only while prerendering. The browser never loads it: search and the pickup redraw read the per-list summaries (`virtual:med-db/videos`, `songs`, `people`), which load as separate chunks on first use.
- The pages embed the Niconico and YouTube players, and a document with Cross-Origin-Embedder-Policy refuses an embed that does not send the header itself, so the pages send the opener and resource policies but no embedder policy. A new origin for thumbnails or players goes in `EMBEDDED_VIDEO_SOURCES`.
- A list draws its first 100 rows and adds 100 more each time its end comes near the screen (`ListResults` with plover's `NearEnd`). The lists hold thousands of rows, and drawing them all at once took seconds of layout. Every new list of rows goes through it.

The files in `data/` are the whole database of med-db. Every push to main renders every page from them, so a change here is live after the deploy. Edit them by hand or with a script, and commit; nothing else writes the site.

- `data/videos/<id>.json` is a Niconico or YouTube video: a medley, a collab, or a video that a part quotes. `data/songs/<id>.json` is a song, and `data/people/<id>.json` is a person who made parts. The file name is the id, and the URL of its page is `/videos/<id>`, `/songs/<id>` or `/people/<id>`. A new entry takes the next free number. Never renumber an entry, because its URL is shared.
- Leave a field out instead of writing an empty value. The schema is `VideoFile`, `SongFile` and `PersonFile` in `src/shared/catalog/model/files.ts`, and the build fails on a file that does not match it or on a part that names a missing song, video or person.
- `parts` of a video lists its parts in order. A part names its song with `song`, the video it quotes with `refVideo`, and its makers with `staff` (`role` is `audio`, `video` or `other`; use `other` when the source does not split audio from video).
- Before adding a video, look for its `videoId` or URL in `data/videos/`. Before adding a song or a person, look for its title, name or alias in `data/songs/` and `data/people/`; a spelling variant goes into `aliases` of the existing entry instead of a new file. Two people cannot share a name.
- Set `"partsOrdered": true` only when the order of `parts` is the order in the video. A song page counts the songs right before and after it over ordered videos, and the songs layered over it where `startSec`–`endSec` of parts overlap, so give both to every part of a video that layers songs.
- A song keeps free-form items, such as its composer, remixer or release year, in `facts`, not in `note`.

- The owner wants anyone to be able to register eventually, but in stages: edit history, external IDs and write limits come first, and open registration only after them. Keep the site closed to search engines until then. The owner registers by passkey invitation only.
