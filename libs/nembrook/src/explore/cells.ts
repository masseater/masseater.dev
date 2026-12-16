import { Icon } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { clock } from "@r_masseater/quinvaro";
import { Option, pipe } from "effect";
import { User } from "lucide";

import { ExplorePageMessage } from "#/explore/messages.ts";
import type { AnyPick, ExploreMessage, Markup } from "#/explore/messages.ts";
import { signed } from "#/format.ts";
import { PlayButton } from "#/preview-audio/index.ts";
import type { AnyPlayback } from "#/preview-audio/index.ts";
import { placedBars } from "#/project/index.ts";
import type { Block } from "#/project/index.ts";
import { barSeconds } from "#/song/index.ts";
import type { Library } from "#/song/index.ts";

import { DropIdea } from "./ideas.ts";

/** @hime5 nembrook.cells.place */
const PLACE = "タイムラインに置く";

/**
 * @stability experimental
 * @hime5 nembrook.explore.cells.listing
 */
export interface Listing {
  readonly html: Markup;
  readonly library: Library;
  readonly blocks: readonly Block[];
  readonly playback: AnyPlayback;
}

/**
 * @stability experimental
 * @hime5 nembrook.explore.cells.spot
 */
export interface Spot {
  readonly key: string;
  readonly bar: number;
  readonly shift: Option.Option<number>;
  readonly mine: boolean;
}

/** @stability experimental */
export const Where = ({
  listing: { html, library },
  spot: { key, bar, shift, mine },
}: Readonly<{ listing: Listing; spot: Spot }>): HtmlElement<ExploreMessage, "div"> => {
  const song = library.lookup(key);
  const title = pipe(
    song,
    Option.map((found) => found.title),
    Option.getOrElse(() => key),
  );
  const at = pipe(
    song,
    Option.map((found) => clock(barSeconds({ song: found, bar }))),
    Option.getOrElse(() => ""),
  );
  const moved = pipe(
    shift,
    Option.map((semitones) => html.span.class("mono").children(signed(semitones))),
    Option.toArray,
  );
  const name = html.span(mine && Icon(html, { node: User }), title);
  return html.div.key(key).class("sg").children(name, html.span.class("mono").children(at), moved);
};

/** @stability experimental */
export const PlacedCell = ({
  listing: { html, blocks },
  source,
}: Readonly<{ listing: Listing; source: string }>): HtmlElement<ExploreMessage, "td"> => {
  const span = pipe(
    placedBars({ blocks, from: source }),
    Option.getOrElse(() => ""),
  );
  return html.td.class("m").children(span);
};

/** @stability experimental */
export const Actions = ({
  listing: { html, playback },
  pick,
  mine,
  listen,
}: Readonly<{
  listing: Listing;
  pick: AnyPick;
  mine: Option.Option<string>;
  listen: string;
}>): HtmlElement<ExploreMessage, "td"> => {
  const play = PlayButton({
    html,
    playback,
    id: pick.play,
    label: listen,
    text: Option.none(),
    onPress: ExplorePageMessage.ClickedListen({ pick }),
  });
  const place = html.button
    .class("btn pri")
    .attr("type", "button")
    .on("click", ExplorePageMessage.ClickedPlace({ pick }))
    .children(PLACE);
  const drop = pipe(
    mine,
    Option.map((id) => DropIdea({ html, id })),
    Option.toArray,
  );
  return html.td(html.div.class("acts").children(play, place, drop));
};
