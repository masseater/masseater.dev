# med-db data

These files are the whole database of med-db. Every push to main renders every page from them, so a change here is live after the deploy. Edit them by hand or with a script, and commit; nothing else writes the site.

- `videos/<id>.json` is a Niconico or YouTube video: a medley, a collab, or a video that a part quotes. `songs/<id>.json` is a song, and `people/<id>.json` is a person who made parts. The file name is the id, and the URL of its page is `/videos/<id>`, `/songs/<id>` or `/people/<id>`. A new entry takes the next free number. Never renumber an entry, because its URL is shared.
- Leave a field out instead of writing an empty value. The schema is `VideoFile`, `SongFile` and `PersonFile` in `src/shared/catalog/model/files.ts`, and the build fails on a file that does not match it or on a part that names a missing song, video or person.
- `parts` of a video lists its parts in order. A part names its song with `song`, the video it quotes with `refVideo`, and its makers with `staff` (`role` is `audio`, `video` or `other`; use `other` when the source does not split audio from video).
- Before adding a video, look for its `videoId` or URL in `videos/`. Before adding a song or a person, look for its title, name or alias in `songs/` and `people/`; a spelling variant goes into `aliases` of the existing entry instead of a new file. Two people cannot share a name.
- Set `"partsOrdered": true` only when the order of `parts` is the order in the video. A song page counts the songs right before and after it over ordered videos, and the songs layered over it where `startSec`–`endSec` of parts overlap, so give both to every part of a video that layers songs.
- A song keeps free-form items such as 作者, リミキサー or 発売年 in `facts`, not in `note`.
