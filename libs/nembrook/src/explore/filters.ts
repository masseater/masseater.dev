import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import { ExplorePageMessage, KINDS } from "#/explore/messages.ts";
import type { ExploreMessage, ExploreModel, Markup } from "#/explore/messages.ts";
import { SongOptions } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";

/** @hime5 nembrook.filters.names */
const NAMES = { stack: "重ねる", join: "つなぐ" } as const;

/** @hime5 nembrook.filters.copy */
const COPY = {
  kinds: "候補の種類",
  hot: "熱い所どうし",
  filter: "曲で絞る",
  all: "すべての曲",
} as const;

type Kind = (typeof KINDS)[number];

const Seg = (html: Markup, current: Kind, kind: Kind): HtmlElement<ExploreMessage, "button"> =>
  html.button
    .key(kind)
    .class("seg", current === kind && "on")
    .attrs({ type: "button", "aria-pressed": `${current === kind}` })
    .on("click", ExplorePageMessage.ClickedKind({ kind }))
    .children(NAMES[kind]);

const Kinds = (html: Markup, current: Kind): HtmlElement<ExploreMessage, "div"> => {
  const segs = pipe(
    KINDS,
    Arr.map((kind) => Seg(html, current, kind)),
  );
  return html.div.class("segs").attrs({ role: "group", "aria-label": COPY.kinds }).children(segs);
};

const HotOnly = (html: Markup, checked: boolean): HtmlElement<ExploreMessage, "label"> => {
  const box = html.input
    .attrs({ id: "hotonly", type: "checkbox" })
    .checked(checked)
    .on("change", (payload) => ExplorePageMessage.ToggledHotOnly({ checked: payload.checked }));
  return html.label.class("check").children(box, COPY.hot);
};

const SongFilter = (
  html: Markup,
  current: string,
  songs: readonly Song[],
): HtmlElement<ExploreMessage, "div"> => {
  const options = SongOptions({ html, songs });
  const select = html.select
    .attr("id", "filter")
    .value(current)
    .on("change", ({ value }) => ExplorePageMessage.ChangedSong({ key: value }))
    .children(html.option.attr("value", "").children(COPY.all), options);
  return html.div(html.label.class("sr").attr("for", "filter").children(COPY.filter), select);
};

/** @stability experimental */
export const Filters = ({
  html,
  model,
  songs,
}: Readonly<{
  html: Markup;
  model: ExploreModel;
  songs: readonly Song[];
}>): HtmlElement<ExploreMessage, "div"> =>
  html.div
    .class("row")
    .children(
      Kinds(html, model.kind),
      HotOnly(html, model.hotOnly),
      SongFilter(html, model.song, songs),
    );
