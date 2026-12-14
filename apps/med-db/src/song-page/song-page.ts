import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { foundHead, songMeta } from "#/catalog-views/index.ts";
import { ReadSong } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { messages, LoadedFound, PageSections, Titled, TitledWhenAny } from "#/ui/index.ts";
import { VideoList, usedParts, usedVia } from "#/video/index.ts";

import { SongFacts } from "./song-facts.ts";
import { SongHeader } from "./song-header.ts";
import { AdjacentSongs, LayeredSongs } from "./song-neighbors.ts";

/** @stability experimental */
export const SongPage = Html.component({
  name: "SongPage",
  props: Schema.Struct({ route: AppRoute.subset(["Song"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { song: { query: ReadSong, args: ({ props }) => ({ id: props.route.params.id }) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  head: ({ queries }) => foundHead(queries.song, songMeta),
  view: (html) =>
    LoadedFound(html, {
      result: html.queries.song,
      shown: (song) => {
        const direct = VideoList(html, { videos: song.direct, describe: usedParts });
        const indirect = TitledWhenAny(html, {
          title: messages.text("songIndirect"),
          items: song.indirect,
          content: (videos) => VideoList(html, { videos, describe: usedVia }),
        });
        return PageSections(html).children(
          SongHeader(html, song),
          SongFacts(html, song.facts),
          AdjacentSongs(html, song.neighbors),
          LayeredSongs(html, song.neighbors),
          Titled(html, { title: messages.text("songDirect"), count: song.direct.length }, direct),
          indirect,
        );
      },
    }),
});
