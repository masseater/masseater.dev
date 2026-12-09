import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { Playback } from "#/preview-audio/index.ts";
import { barsToSeconds } from "#/project/index.ts";
import type { Roll } from "#/render-medley/index.ts";
import {
  BAR_WIDTH,
  shownBars,
  TIMELINE,
  TIMELINE_MIDI,
  TimelinePageMessage,
} from "#/timeline/model/index.ts";
import type { TimelineMessage } from "#/timeline/model/index.ts";

import type { Board } from "./board.ts";
import { JoinLane, Lane } from "./lanes.ts";

/** @hime5 nembrook.grid.first */
const FIRST = 0;

/** @hime5 nembrook.grid.next */
const NEXT = 1;

/** @hime5 nembrook.grid.lead-every */
const LEAD_EVERY = 4;

/** @hime5 nembrook.grid.joins */
const JOINS = "つなぎ";
const isPlaying = Playback.is("Playing");

/**
 * @stability experimental
 * @hime5 nembrook.timeline.ui.grid.part
 */
export type Part = HtmlElement<TimelineMessage, "div">;

const Tick = ({ html, model }: Board, bar: number): HtmlElement<TimelineMessage, "button"> => {
  const lead = bar % LEAD_EVERY === FIRST;
  return html.button
    .key(String(bar))
    .class("num", lead && "lead", model.from > FIRST && model.from === bar && "from")
    .attrs({ type: "button", "aria-label": `小節 ${bar + NEXT} から` })
    .on("click", TimelinePageMessage.ClickedBar({ bar }))
    .children(lead && String(bar + NEXT));
};

const Ruler = (board: Board, bars: number, columns: string): Part => {
  const ticks = pipe(
    Arr.range(FIRST, bars - NEXT),
    Arr.map((bar) => Tick(board, bar)),
  );
  return board.html.div.class("ruler").style({ gridTemplateColumns: columns }).children(ticks);
};

const RollLane = ({ html }: Board, roll: Roll, width: number): Part =>
  html.div
    .key(roll.name)
    .class("roll")
    .children(
      html.svg
        .attrs({
          viewBox: `0 0 ${width} ${roll.rows}`,
          preserveAspectRatio: "none",
          role: "img",
          "aria-label": roll.name,
        })
        .style({ width: `${width * BAR_WIDTH}px` })
        .children(html.path.attr("d", roll.path)),
    );

const Rolls = (board: Board, bars: number): readonly Part[] =>
  pipe(
    board.model.roll,
    Arr.map((roll) => RollLane(board, roll, bars)),
  );

const Labels = (board: Board): Part => {
  const { html, layers } = board;
  const names = pipe(
    Arr.range(NEXT, layers),
    Arr.map((layer) => html.div.key(String(layer)).class("lbl").children(`レイヤー ${layer}`)),
  );
  return html.div.class("labels").children(
    html.div.class("rulerpad"),
    names,
    html.div.class("lbl").children(JOINS),
    pipe(
      board.model.roll,
      Arr.map((roll) => html.div.key(roll.name).class("lbl roll-lbl").children(roll.name)),
    ),
  );
};

const Head = ({ html, playback, model, total, bpm }: Board): Option.Option<Part> => {
  if (!isPlaying(playback) || ![TIMELINE, TIMELINE_MIDI].includes(playback.id)) {
    return Option.none();
  }
  const bars = total - model.from;
  const head = html.div
    .attr("id", "playhead")
    .style({ animationDuration: `${barsToSeconds({ bars, bpm })}s` });
  const track = html.div
    .class("track")
    .style({ left: `${model.from * BAR_WIDTH}px`, width: `${bars * BAR_WIDTH}px` })
    .children(head);
  return Option.some(track);
};

/** @stability experimental */
export const Grid = (board: Board): Part => {
  const { html, layers, total } = board;
  const bars = shownBars(total);
  const columns = `repeat(${bars}, ${BAR_WIDTH}px)`;
  const lanes = pipe(
    Arr.range(FIRST, layers - NEXT),
    Arr.map((layer) => Lane({ board, layer, columns })),
  );
  const canvas = html.div
    .class("canvas")
    .style({ width: `${bars * BAR_WIDTH}px` })
    .children(
      Ruler(board, bars, columns),
      lanes,
      JoinLane({ board, columns }),
      Rolls(board, bars),
      Option.toArray(Head(board)),
    );
  return html.div
    .class("tl")
    .children(Labels(board), html.div.class("scroller").attr("id", "scroller").children(canvas));
};
