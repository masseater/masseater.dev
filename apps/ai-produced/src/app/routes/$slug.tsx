import { createFileRoute } from "@tanstack/react-router";

import { loadSong, songHead, SongPage } from "#/pages/song/index.ts";

export const Route = createFileRoute("/$slug")({
  loader: ({ params }) => loadSong(params),
  head: ({ loaderData }) => songHead(loaderData),
  component: SongPage,
});
