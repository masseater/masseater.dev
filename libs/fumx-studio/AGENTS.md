# @masseater.dev/fumx-studio

This workspace turns a `.fumx` song into sound in the browser. It renders each track and bus into stereo stems, mixes them, and hands the stems and the mix to `libs/daw-view`.

Every song on `apps/ai-produced` plays through this workspace. Sound that only one song needs goes into that song's plugin modules, which the song's `.fumx` declares with `plugin`.

Track buses are made only when a plugin asks for them, because a stereo bus of a five-minute song takes about 100 MB. A part that a mix plugin renders must not depend on state that other parts change, so that rendering in workers and on the calling thread gives the same samples.
