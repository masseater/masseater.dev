import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { barsToSeconds } from "#/entities/project/index.ts";
import { Playback } from "#/features/preview-audio/index.ts";
import { BAR_WIDTH, shownBars } from "#/pages/timeline/model/grid.ts";
import { TIMELINE, TIMELINE_MIDI, TimelinePageMessage } from "#/pages/timeline/model/messages.ts";
import type { TimelineMessage } from "#/pages/timeline/model/messages.ts";

import type { Board } from "./board.ts";
import { JoinLane, Lane } from "./lanes.ts";

const FIRST = 0;
const NEXT = 1;
const LEAD_EVERY = 4;
const JOINS = "つなぎ";
const isPlaying = Playback.is("Playing");

type Part = HtmlElement<TimelineMessage, "div">;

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

const Labels = ({ html, layers }: Board): Part => {
  const names = pipe(
    Arr.range(NEXT, layers),
    Arr.map((layer) => html.div.key(String(layer)).class("lbl").children(`レイヤー ${layer}`)),
  );
  return html.div
    .class("labels")
    .children(html.div.class("rulerpad"), names, html.div.class("lbl").children(JOINS));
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
      Option.toArray(Head(board)),
    );
  return html.div
    .class("tl")
    .children(Labels(board), html.div.class("scroller").attr("id", "scroller").children(canvas));
};
