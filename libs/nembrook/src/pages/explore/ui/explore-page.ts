import { Option, pipe } from "effect";

import { listedSongs } from "#/entities/song/index.ts";
import { ExplorePageDef } from "#/pages/explore/model/definition.ts";
import { ideaUpdates } from "#/pages/explore/model/idea-updates.ts";
import { PAGE } from "#/pages/explore/model/messages.ts";
import { pickUpdates } from "#/pages/explore/model/pick-updates.ts";
import { deskOf, playbackOf } from "#/widgets/desk/index.ts";

import { ExploreScreen } from "./screen.ts";

const exploreView = ExplorePageDef.view((html, model) => {
  const playback = playbackOf(html.queries);
  const screen = pipe(
    deskOf(html.queries),
    Option.map(({ library, songbook, work }) =>
      ExploreScreen({
        listing: { html, library, blocks: work.blocks, playback },
        model,
        songbook,
        work,
        songs: listedSongs({ library, keys: html.props.project.songs ?? [] }),
      }),
    ),
  );
  return Option.getOrElse(screen, () => html.main());
});

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const ExplorePage = ExplorePageDef.make({
  init: () => ({ kind: "stack", hotOnly: true, song: "", limit: PAGE, idea: "", busy: false }),
  update: {
    ClickedKind: (step, { kind }) => step.evolve({ kind, limit: PAGE }),
    ToggledHotOnly: (step, { checked }) => step.evolve({ hotOnly: checked, limit: PAGE }),
    ChangedSong: (step, { key }) => step.evolve({ song: key, limit: PAGE }),
    ClickedMore: (step) => step.evolve({ limit: (limit) => limit + PAGE }),
    UpdatedIdea: (step, { value }) => step.evolve({ idea: value }),
    ...ideaUpdates,
    ...pickUpdates,
  },
  view: exploreView,
});
