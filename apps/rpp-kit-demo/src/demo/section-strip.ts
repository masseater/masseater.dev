import { verbatim } from "@masseater.dev/plover";
import { Series, Text, Visible } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Section } from "rpp-kit";

import { Playhead } from "#/play-song/index.ts";
import { percentOf, seriesOf, song } from "#/song/index.ts";

/** @hime5 rpp-kit-demo.section-strip.label-offset */
const LABEL_OFFSET = "4";

/** @hime5 rpp-kit-demo.section-strip.height */
const HEIGHT = "32";

/** @stability experimental */
export type Svg<Msg> = Html.SvgElement<Msg, never, SVGSVGElement, "svg">;

const widthOf = (section: Section): string => percentOf(section.end - section.start);

const SectionLabel = <Msg>({
  html,
  section,
}: Readonly<{ html: Html.H<Msg>; section: Section }>): Svg<Msg> =>
  Visible(html.svg, { from: "sm" })
    .key(`label-${String(section.start)}`)
    .attr("overflow", "hidden")
    .attr("width", widthOf(section))
    .attr("x", percentOf(section.start))
    .children(
      Text(html.svgText, { size: "xs", bold: true })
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
    .attr("width", "100%")
    .attr("height", HEIGHT)
    .children(
      ...pipe(
        song.sections,
        Arr.map((section, index) =>
          Series(html.rect, { series: seriesOf(index) })
            .key(`band-${String(section.start)}`)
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
