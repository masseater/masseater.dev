import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Button, Cluster, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  return Cluster(html.div, { gap: "md" }).children(
    Button(html, { onPress: onToggle }).children(labelOf(playing)),
    Text(html.span, { size: "sm", numeric: true }).children(clock),
    Text(html.span, { size: "sm", quiet: true }).children(sectionAt(position)),
    Text(Cluster(html.span, { gap: "sm" }), { size: "xs", quiet: true }).children(
      html.span.children(bpm),
      html.span.children(meter),
    ),
  );
};
