import { createFileRoute } from "@tanstack/react-router";

import { songListHead, SongListPage } from "#/pages/song-list/index.ts";

export const Route = createFileRoute("/")({
  head: () => songListHead,
  component: SongListPage,
});
