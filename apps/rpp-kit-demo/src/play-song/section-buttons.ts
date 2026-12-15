import { verbatim } from "@masseater.dev/plover";
import { Button, Cluster } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  Button(html, { onPress: onSeek(section.start), variant: "outline", size: "sm" })
    .key(String(section.start))
    .children(verbatim(section.name));

/** @stability experimental */
export const SectionButtons = <Msg>({
  html,
  onSeek,
}: Readonly<{ html: Html.H<Msg>; onSeek: Seek<Msg> }>): HtmlElement<Msg, "div"> =>
  Cluster(html.div, { gap: "xs" }).children(
    pipe(
      song.sections,
      Arr.map((section) => SectionButton({ html, section, onSeek })),
    ),
  );
