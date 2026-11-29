import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option } from "effect";

import { clockOf, song } from "#/entities/song/index.ts";
import { transport } from "#/shared/config/index.ts";

const labelOf = (playing: boolean): string => {
  if (playing) {
    return transport.stop;
  }
  return transport.play;
};

const sectionAt = (position: number): string =>
  Option.match(
    Arr.findFirst(song.sections, ({ start, end }) => start <= position && position < end),
    { onNone: () => "", onSome: ({ name }) => name },
  );

const BPM = `${String(song.tempo.bpm)} ${transport.bpm}`;

const METER = `${String(song.tempo.numerator)}/${String(song.tempo.denominator)}`;

/** @stability experimental */
export const Transport = <Msg>({
  html,
  position,
  playing,
  onToggle,
}: Readonly<{
  html: Html.H<Msg>;
  position: number;
  playing: boolean;
  onToggle: Msg;
}>): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-wrap items-center gap-4")
    .children(
      html.button
        .attr("type", "button")
        .class("bg-primary text-primary-foreground rounded-lg px-4 py-2 font-semibold")
        .on("click", onToggle)
        .children(labelOf(playing)),
      html.span
        .class("text-sm tabular-nums")
        .children(`${clockOf(position)} / ${clockOf(song.length)}`),
      html.span.class("text-muted-foreground text-sm").children(sectionAt(position)),
      html.span
        .class("text-muted-foreground ml-auto flex gap-3 text-xs")
        .children(html.span.children(BPM), html.span.children(METER)),
    );
