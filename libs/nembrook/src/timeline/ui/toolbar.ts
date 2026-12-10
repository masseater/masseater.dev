import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Boolean as Bool, Option, pipe } from "effect";
import { Plus } from "lucide";

import { PlayButton } from "#/preview-audio/index.ts";
import { SongOptions } from "#/song/index.ts";
import type { Song } from "#/song/index.ts";
import { TIMELINE, TIMELINE_MIDI, TimelinePageMessage } from "#/timeline/model/index.ts";
import type { TimelineMessage } from "#/timeline/model/index.ts";

import type { Board } from "./board.ts";

/** @hime5 nembrook.toolbar.start */
const START = 0;

/** @hime5 nembrook.toolbar.next */
const NEXT = 1;

/** @hime5 nembrook.toolbar.copy */
const COPY = {
  song: "置く曲",
  add: "末尾に置く",
  layer: "レイヤーを追加",
  all: "通して聴く",
  midi: "MIDI で通して聴く",
  building: "MIDI を作成中",
  clashes: "確認",
} as const;

const Clashes = ({
  html,
  problems,
}: Pick<Board, "html"> & Readonly<{ problems: readonly string[] }>): Option.Option<
  HtmlElement<TimelineMessage, "details">
> => {
  const lines = pipe(
    problems,
    Arr.map((line) => html.li.key(line).children(line)),
  );
  const summary = html.summary.children(`${COPY.clashes} ${problems.length} 件`);
  return Bool.match(problems.length > START, {
    onFalse: () => Option.none(),
    onTrue: () =>
      Option.some(
        html.details.class("cap").children(summary, html.ul.class("notes").children(lines)),
      ),
  });
};

const midiCaption = (from: number): string =>
  Bool.match(from > START, {
    onFalse: () => COPY.midi,
    onTrue: () => `小節 ${from + NEXT} から MIDI で聴く`,
  });

/**
 * @stability experimental
 * @hime5 nembrook.timeline.ui.toolbar.tools
 */
export type Tools = Pick<Board, "html" | "model" | "playback"> &
  Readonly<{ songs: readonly Song[] }>;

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
  const midi = PlayButton({
    html,
    playback,
    id: TIMELINE_MIDI,
    label: COPY.midi,
    text: Option.some(
      Bool.match(model.building, {
        onFalse: () => midiCaption(model.from),
        onTrue: () => COPY.building,
      }),
    ),
    onPress: TimelinePageMessage.ClickedPlayMidi(),
  });
  const note = Bool.match(model.note === "", {
    onFalse: () => [html.span.class("cap").attr("role", "status").children(model.note)],
    onTrue: () => [],
  });
  return html.div
    .class("stack")
    .children(
      html.div
        .class("row between")
        .children(AddForm(tools), html.div.class("row").children(layer, note, play, midi)),
      Option.toArray(Clashes({ html, problems: model.problems })),
    );
};
