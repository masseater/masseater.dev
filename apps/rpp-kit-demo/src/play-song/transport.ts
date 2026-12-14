import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { clockOf, song } from "#/song/index.ts";

const labelOf = (playing: boolean): LocalizedText => {
  if (playing) {
    return messages.text("stop");
  }
  return messages.text("play");
};

const sectionAt = (position: number): LocalizedText =>
  Option.match(
    Arr.findFirst(song.sections, ({ start, end }) => start <= position && position < end),
    { onNone: () => verbatim(""), onSome: ({ name }) => verbatim(name) },
  );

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
}>): HtmlElement<Msg, "div"> => {
  const clock = messages.text("clock", {
    position: clockOf(position),
    length: clockOf(song.length),
  });
  const bpm = messages.text("bpm", { bpm: song.tempo.bpm });
  const meter = messages.text("meter", {
    numerator: song.tempo.numerator,
    denominator: song.tempo.denominator,
  });
  return html.div
    .class("flex flex-wrap items-center gap-4")
    .children(
      html.button
        .attr("type", "button")
        .class("bg-primary text-primary-foreground rounded-lg px-4 py-2 font-semibold")
        .on("click", onToggle)
        .children(labelOf(playing)),
      html.span.class("text-sm tabular-nums").children(clock),
      html.span.class("text-muted-foreground text-sm").children(sectionAt(position)),
      html.span
        .class("text-muted-foreground ms-auto flex gap-3 text-xs")
        .children(html.span.children(bpm), html.span.children(meter)),
    );
};
