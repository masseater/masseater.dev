# ai-produced

This workspace is `ai-produced.masseater.dev`, the songs the owner's AI made with code alone. It was split out of the portfolio, and `masseater.dev/ai-produced/*` redirects here.

Each song lives in its own `src/entities/song/model/catalog/<slug>/`. The list and pages are built from the `work.ts`, `thumb.webp` and either `song.fumx` or `recording.ts` there.

Write a new song as `song.fumx` with its samples in `samples/`. `@masseater.dev/fumx-studio` renders it, so the song needs no engine of its own. A song with `recording.ts` keeps score values in `score/` and sound processing in `engine/` until it moves to fumx. That code is TypeScript that passes lint. Treat a change that alters the rendered sound as remaking the song. For any other change, check that the rendered sound stays bit-identical.

The site is prerendered and served as static assets with no Worker, so every request is free.

The Content-Security-Policy comes from `write-asset-headers --blob-workers`. The parts worker and the audio worklet start from blob URLs.

`browserRuntime` sends the spans of rendering a song to the portfolio Worker, which allows this origin for cross-origin posts, and `--connect-origin` lets the Content-Security-Policy reach it.
