import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Section } from "rpp-kit";

import { Playhead } from "#/play-song/index.ts";
import { fillOf, percentOf, song } from "#/song/index.ts";

/** @hime5 rpp-kit-demo.section-strip.label-offset */
const LABEL_OFFSET = "4";

/** @stability experimental */
export type Svg<Msg> = Html.SvgElement<Msg, never, SVGSVGElement, "svg">;

const widthOf = (section: Section): string => percentOf(section.end - section.start);

const SectionLabel = <Msg>({
  html,
  section,
}: Readonly<{ html: Html.H<Msg>; section: Section }>): Svg<Msg> =>
  html.svg
    .key(`label-${String(section.start)}`)
    .class("hidden sm:block")
    .attr("overflow", "hidden")
    .attr("width", widthOf(section))
    .attr("x", percentOf(section.start))
    .children(
      html.svgText
        .class("fill-card text-xs")
        .attr("dominant-baseline", "middle")
        .attr("x", LABEL_OFFSET)
        .attr("y", "50%")
        .children(verbatim(section.name)),
    );

/** @stability experimental */
export const SectionStrip = <Msg>({
  html,
  position,
}: Readonly<{ html: Html.H<Msg>; position: number }>): Svg<Msg> =>
  html.svg
    .attr("aria-hidden", "true")
    .class("block h-8 min-w-0 flex-1")
    .children(
      ...pipe(
        song.sections,
        Arr.map((section, index) =>
          html.rect
            .key(`band-${String(section.start)}`)
            .class(fillOf(index))
            .attr("height", "100%")
            .attr("width", widthOf(section))
            .attr("x", percentOf(section.start)),
        ),
      ),
      ...pipe(
        song.sections,
        Arr.map((section) => SectionLabel({ html, section })),
      ),
      Playhead({ html, position }),
    );
