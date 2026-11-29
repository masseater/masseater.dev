# @masseater.dev/ruvo

This workspace holds the parts of ruvo, a tool for building a medley out of several songs. ruvo runs as a private claude.ai page, so nothing here is deployed.

- Songs, their audio, stems, MIDI and transcriptions never enter this repository. They stay on the machine that analysed them. Tests build their songs with `tune` from `#/entities/song/index.test.support.ts`.
- `write-songbook` takes the song files in the order the page lists them. That order decides ties in the ranking.
- A score counts what can be counted: semitone clashes between two melodies and between a melody and the other song's chords, and the share of beats where the chords agree. It does not say whether a stack sounds good.
