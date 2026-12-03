# @masseater.dev/desktop-shell

This workspace holds the window and app behavior shared by the Tauri desktop apps.

It also holds the access token the desktop apps share to serve MCP on the user's own PC, and the local MCP server behind a bearer token.

Every desktop app adds `telemetry_plugin()`, through `builder` or by hand, wraps its invoke handler in `traced_commands`, and needs `otlp: http://otlp.localhost` in its `connect-src`.

Each app needs `plugins.updater` in `tauri.conf.json` with its public key and the feed `https://github.com/masseater/masseater.dev/releases/download/<name>-updater/latest.json`, plus `createUpdaterArtifacts` in `tauri.release.conf.json`. The `updater-key` task makes the signing key in the `<name>-release` environment and prints the public key.

The apps built on it are tools to make creative work with an AI: a person marks or comments on a range of media, and an MCP built into the app lets the AI read it. The point of such a tool is to teach the AI the owner's taste by using other people's works, not to have an AI review a rendered frame. Keep plain text comments out of it, because FrameJam already does that.
