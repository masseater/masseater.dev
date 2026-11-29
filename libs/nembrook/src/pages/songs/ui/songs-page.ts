import { Html } from "@effect/ui/html";
import { Option, String as Str, pipe } from "effect";

import { waitingRequests } from "#/entities/project/index.ts";
import { listedSongs } from "#/entities/song/index.ts";
import { SendRequest } from "#/features/ask-claude/index.ts";
import { TogglePlayback, auditionClips } from "#/features/preview-audio/index.ts";
import {
  SongsPageMessage,
  SongsPageModel,
  SongsPageProps,
  SONG_LINK,
  spotId,
} from "#/pages/songs/model/messages.ts";
import { deskOf, deskQueries, playbackOf } from "#/widgets/desk/index.ts";

import { LinkForm } from "./link-form.ts";
import { SongTable } from "./song-table.ts";

const KIND = "add-song";
const BARS = { hot: 8, heat: 4 } as const;

const SongsPageDef = Html.component({
  name: "SongsPage",
  props: SongsPageProps,
  model: SongsPageModel,
  message: SongsPageMessage,
  queries: deskQueries,
});

const submittedLink = SongsPageDef.update("SubmittedLink", (step) => {
  const url = Str.trim(step.model.link);
  if (!SONG_LINK.test(url)) {
    return step.evolve({ invalid: true });
  }
  const text = `曲を追加して、丸ごと MIDI にしてほしい。${url}`;
  const request = SendRequest.make({ project: step.props.project.id, kind: KIND, text, url });
  return step.evolve({ link: "" }).run(request);
});

const clickedSpot = SongsPageDef.update("ClickedSpot", (step, spot) => {
  const song = pipe(
    deskOf(step.queries),
    Option.flatMap(({ library }) => library.lookup(spot.key)),
  );
  if (Option.isNone(song)) {
    return step.model;
  }
  const clips = auditionClips({ song: song.value, bar: spot.bar, bars: BARS[spot.part] });
  return step.run(TogglePlayback.make({ id: spotId(spot), clips }));
});

const songsView = SongsPageDef.view((html, model) => {
  const playback = playbackOf(html.queries);
  const table = pipe(
    deskOf(html.queries),
    Option.map(({ library, work }) =>
      SongTable({
        html,
        library,
        songs: listedSongs({ library, keys: html.props.project.songs ?? [] }),
        waiting: waitingRequests({ requests: work.requests, kind: KIND }),
        playback,
      }),
    ),
  );
  return html.main(
    html.h1.class("sr").children("曲"),
    LinkForm({ html, link: model.link, invalid: model.invalid, ask: KIND }),
    Option.toArray(table),
  );
});

/** @stability experimental */
// oxlint-disable-next-line effecttsgo/missing-pipeable-signature -- Effect UI components are called as (html, options)
export const SongsPage = SongsPageDef.make({
  init: () => ({ link: "", invalid: false }),
  update: {
    UpdatedLink: (step, { value }) => step.evolve({ link: value, invalid: false }),
    SubmittedLink: submittedLink,
    ClickedSpot: clickedSpot,
  },
  view: songsView,
});
