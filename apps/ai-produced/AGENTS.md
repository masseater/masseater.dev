# ai-produced

This workspace is `masseater.dev/ai-produced`, the songs the owner's AI made with code alone.

Write a new song as `song.fumx` with its samples in `samples/`. Treat a change that alters the rendered sound as remaking the song. For any other change, check that the rendered sound stays bit-identical.

Mute and solo must work on every track of every song, with no partial support. Keep the song engines in TypeScript unless a measurement shows that Rust with wasm is needed. Put no Python in the tools. A step that needs REAPER or an OpenUtau singer runs on the owner's Windows PC from the cloud over `ssh win`, and the result returns through a GitHub branch.
