import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Section } from "rpp-kit";

import { song } from "#/song/index.ts";

/** @stability experimental */
export type Seek<Msg> = (time: number) => Msg;

const SectionButton = <Msg>({
  html,
  section,
  onSeek,
}: Readonly<{ html: Html.H<Msg>; section: Section; onSeek: Seek<Msg> }>): HtmlElement<
  Msg,
  "button"
> =>
  html.button
    .key(String(section.start))
    .attr("type", "button")
    .class("bg-card border-border rounded border px-2 py-1 text-xs")
    .on("click", onSeek(section.start))
    .children(verbatim(section.name));

/** @stability experimental */
export const SectionButtons = <Msg>({
  html,
  onSeek,
}: Readonly<{ html: Html.H<Msg>; onSeek: Seek<Msg> }>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-wrap gap-1").children(
    pipe(
      song.sections,
      Arr.map((section) => SectionButton({ html, section, onSeek })),
    ),
  );
