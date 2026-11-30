# @masseater.dev/mosaic-build

This workspace builds the files the mosaic art site serves for each character.

Changing `site.rs` or `image.rs` changes the revision of the published files, and every character's files are rebuilt.

The daily build of a character resumes from the previous run's `.persist` directory and deploys only when every step finished. A run that cannot finish stops the build after 300 minutes (`BUILD_MINUTES` in `bin/character.ts`), keeps what was built and does not deploy, so that the save step runs before the job's 360-minute timeout. Measured on 2026-11-30, a cold run of miku took 2 h 40 min to crawl VocaDB, 57 min to fetch the thumbnails, 3 min to solve and about 22 min per site variant (8 variants), which is more than one job allows. Later runs fetch only the new songs.

When a build stops at that budget or when the song fetch hits its own 180-minute cap, `bin/character.ts` writes `resume=true`, and the `daily` workflow saves `.persist`, then dispatches `daily` for the same character, so a character finishes and deploys on the same day. A failed fetch does not resume, so an outage of VocaDB does not loop.
