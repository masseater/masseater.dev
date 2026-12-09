import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { foundHead, songMeta } from "#/catalog-views/index.ts";
import { ReadSong } from "#/read-catalog/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { LoadedFound, PageSections, Titled, TitledWhenAny } from "#/ui/index.ts";
import { VideoList, formatTime } from "#/video/index.ts";

import { SongFacts } from "./song-facts.ts";
import { SongHeader } from "./song-header.ts";
import { AdjacentSongs, LayeredSongs } from "./song-neighbors.ts";

/** @hime5 med-db.song-page.direct */
const DIRECT = "この曲が使われたメドレー";

/** @hime5 med-db.song-page.indirect */
const INDIRECT = "引用を経由して使ったメドレー";

/** @hime5 med-db.song-page.used-at */
type UsedAt = Readonly<{ position: number; startSec: number | null }>;

const usedAt = (part: UsedAt): string =>
  Option.match(Option.fromNullOr(part.startSec), {
    onNone: () => `No.${part.position.toString()}`,
    onSome: formatTime,
  });

const describeDirect = ({ parts }: Readonly<{ parts: readonly UsedAt[] }>): string =>
  pipe(parts, Arr.map(usedAt), Arr.join("、"));

const describeIndirect = ({
  via,
}: Readonly<{ via: readonly Readonly<{ title: string }>[] }>): string => {
  const titles = pipe(
    via,
    Arr.map(({ title }) => title),
    Arr.join("、"),
  );
  return `${titles} 経由`;
};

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
        const direct = VideoList(html, { videos: song.direct, describe: describeDirect });
        const indirect = TitledWhenAny(html, {
          title: INDIRECT,
          items: song.indirect,
          content: (videos) => VideoList(html, { videos, describe: describeIndirect }),
        });
        return PageSections(html).children(
          SongHeader(html, song),
          SongFacts(html, song.facts),
          AdjacentSongs(html, song.neighbors),
          LayeredSongs(html, song.neighbors),
          Titled(html, { title: DIRECT, count: song.direct.length }, direct),
          indirect,
        );
      },
    }),
});
