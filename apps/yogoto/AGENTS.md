# yogoto

This workspace is the desktop app yogoto. The owner drops links or files of songs into it. The app keeps the original audio as it is, separates it into stems with BS-RoFormer models, and stores them in a library. AIs that work with songs or samples ask for imports and separations through the MCP the app serves on `127.0.0.1`, and read the resulting files.

Each song folder is `library/songs/<id>/` in the app's local data. It holds `song.json`, the original audio in `sources/`, and the stems in `stems/<separation id>/<stem>.flac`. Stems have the same sample rate and length as the original audio. The shape of `song.json` is defined by the Effect Schema in `libs/yogoto-protocol`.

Do not put other people's songs, or stems made from them, in this repository or the installer.

Each job is a span with a child span for each stage it reports, and the screen API calls are spans too. They go to the trace file that desktop-shell describes.

The screens are served by tauri-plugin-localhost from a free port on `http://127.0.0.1`. When you add a command, also add it to `src-tauri/build.rs` and `capabilities/default.json`. To separate on an NVIDIA GPU, build with the `cuda` feature.

Separate into the finest stems the models allow (vocal with reverb removed and split into lead and backing, the accompaniment into 6 stems, the drums into 5), and let the owner choose the output tracks per model. Import from YouTube, Niconico and SoundCloud links, and detect tempo, key and sections at import. Merge songs with the same title or the same video into one song, judged by an acoustic fingerprint, keep the source audio unchanged without re-encoding, and keep every merged origin. Medley making (choosing sections, matching key and tempo, joining) is another tool, not part of yogoto.
