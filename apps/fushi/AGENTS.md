# fushi

This workspace is the desktop app fushi. The owner groups songs into styles and imports Ableton Live Sets and MIDI files into a style as .fumx. The app finds the chord changes that the songs share and a baseline rarely makes, and the mix settings and the volume and pan moves around section changes that two or more songs share. The owner judges each one, and the kept ones become rules grouped by aim. A style exports as a `StyleRules` JSON file that i68-presets `styleRules` turns into an i68 preset.

The analysis runs in the screen with song-format and i68-presets. The Rust side keeps the library as `library.json` in the app's local data and reads the Chordonomicon genre tables that i68-presets builds. Do not put songs, the tables or the library in this repository or the installer.

The screens are served by tauri-plugin-localhost from a free port on `http://127.0.0.1`. When you add a command, add it to `src-tauri/build.rs` and `capabilities/default.json`. Then regenerate the bindings with `UPDATE_BINDINGS=1 cargo test -p fushi`.

- The unit of the screens is a style, never a person: no author filter or column anywhere. The first screen is a grid of style cards with names only and an add card. Only MIDI tracks become `.fumx`, audio is for playback only, and a style comes out as one i68 preset. The Chordonomicon genre tables are cached under `~/.cache/i68-presets/` and are never committed or distributed.
