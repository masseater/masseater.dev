import { Option, pipe } from "effect";

import { deskOf, playbackOf } from "#/desk/index.ts";
import { ExplorePageDef } from "#/explore/definition.ts";
import { ideaUpdates } from "#/explore/idea-updates.ts";
import { PAGE } from "#/explore/messages.ts";
import { pickUpdates } from "#/explore/pick-updates.ts";
import { listedSongs } from "#/song/index.ts";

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
