import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Boolean as Bool, Option } from "effect";
import { Plus } from "lucide";

import { SongOptions } from "#/entities/song/index.ts";
import type { Song } from "#/entities/song/index.ts";
import { PlayButton } from "#/features/preview-audio/index.ts";
import { TIMELINE, TimelinePageMessage } from "#/pages/timeline/model/messages.ts";
import type { TimelineMessage } from "#/pages/timeline/model/messages.ts";

import type { Board } from "./board.ts";

const START = 0;
const NEXT = 1;
const COPY = {
  song: "置く曲",
  add: "末尾に置く",
  layer: "レイヤーを追加",
  all: "通して聴く",
} as const;

type Tools = Pick<Board, "html" | "model" | "playback"> & Readonly<{ songs: readonly Song[] }>;

const AddForm = ({ html, songs }: Tools): HtmlElement<TimelineMessage, "form"> => {
  const options = SongOptions({ html, songs });
  const submit = html.button
    .class("btn")
    .attr("type", "submit")
    .children(Icon({ html, node: Plus }), COPY.add);
  return html.form
    .class("row")
    .on("submit", ({ fields }) =>
      TimelinePageMessage.SubmittedAddBlock({ song: fields["song"] ?? "" }),
    )
    .children(
      html.label.class("sr").attr("for", "addsong").children(COPY.song),
      html.select.attrs({ id: "addsong", name: "song" }).children(options),
      submit,
    );
};

/** @stability experimental */
export const Toolbar = (tools: Tools): HtmlElement<TimelineMessage, "div"> => {
  const { html, model, playback } = tools;
  const layer = html.button
    .class("btn")
    .attr("type", "button")
    .on("click", TimelinePageMessage.ClickedAddLayer())
    .children(Icon({ html, node: Plus }), COPY.layer);
  const caption = Bool.match(model.from > START, {
    onFalse: () => COPY.all,
    onTrue: () => `小節 ${model.from + NEXT} から聴く`,
  });
  const play = PlayButton({
    html,
    playback,
    id: TIMELINE,
    label: COPY.all,
    text: Option.some(caption),
    onPress: TimelinePageMessage.ClickedPlayAll(),
  });
  return html.div
    .class("row between")
    .children(AddForm(tools), html.div.class("row").children(layer, play));
};
