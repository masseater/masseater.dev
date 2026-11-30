# @masseater.dev/nembrook

This workspace holds the parts of nembrook, a tool for building a medley out of several songs. nembrook runs as a private claude.ai page, so nothing here is deployed.

- Songs, their audio, stems, MIDI and transcriptions never enter this repository. They stay on the machine that analysed them. Tests build their songs with `tune` from `#/entities/song/index.test.support.ts`.
- `write-songbook` takes the song files in the order the page lists them. That order decides ties in the ranking.
- `render-medley` writes a medley as audio with fixed timbres: it arranges the timeline from whole-song data, writes MIDI and renders it with spessasynth_core and a General MIDI SoundFont. The SoundFont, the whole-song files and everything it renders stay outside this repository. It stops before writing anything when its own gate finds a bar without kick, snare or bass, a note off the 32nd grid, or a semitone clash. MIDI events must be added in ascending tick order, because the builder clamps an earlier event to the last tick, and every file needs the tick-0 sync note, because the sequencer skips ahead to the first note otherwise.
- A score counts what can be counted: semitone clashes between two melodies and between a melody and the other song's chords, and the share of beats where the chords agree. It does not say whether a stack sounds good.
- `vp build` writes the page to `dist/` as `index.html` and `app.js`. The published site also needs `data.json` (the songbook that `write-songbook` writes), `audio/<key>.mp3`, `audio/<key>-v.mp3` and `releases/<version>.mp3` next to them. Those files stay outside this repository.
- `index.html` is a fragment with no doctype, `html` or `body`, because claude.ai wraps the page it publishes.
- In the predicate of `html.keepAlive`, read only the Model. In the pinned `@effect/ui` snapshot the predicate's `queries` are not opened, so `AsyncResult.value` on them is always `None` and the kept child never starts.
- A block is selected by `pointerup`, and by `click` only when no pointer made the click. A pointer press sends both events, so selecting on both reports the selection twice.
