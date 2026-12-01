# ai-produced

This workspace is `masseater.dev/ai-produced`, the songs the owner's AI made with code alone. A Workers route sends `masseater.dev/ai-produced*` here and everything else on `masseater.dev` to the portfolio. `ai-produced.masseater.dev` redirects here from the zone stack.

Each song lives in its own `src/entities/song/model/catalog/<slug>/`. The list and pages are built from the `work.ts`, `thumb.webp` and either `song.fumx` or `recording.ts` there.

Write a new song as `song.fumx` with its samples in `samples/`. `@masseater.dev/fumx-studio` renders it, so the song needs no engine of its own. A song with `recording.ts` keeps score values in `score/` and sound processing in `engine/` until it moves to fumx. That code is TypeScript that passes lint. Treat a change that alters the rendered sound as remaking the song. For any other change, check that the rendered sound stays bit-identical.

The site is prerendered and served as static assets with no Worker, so every request is free.

The Content-Security-Policy comes from `write-asset-headers --blob-workers`. The parts worker and the audio worklet start from blob URLs.

`browserRuntime` sends the spans of rendering a song to the portfolio Worker at the same origin, so `connect-src 'self'` is enough.
Mute and solo must work on every track of every song, with no partial support. Keep the song engines in TypeScript unless a measurement shows that Rust with wasm is needed. Put no Python in the tools. A step that needs REAPER or an OpenUtau singer runs on the owner's Windows PC from the cloud over `ssh win`, and the result returns through a GitHub branch.
