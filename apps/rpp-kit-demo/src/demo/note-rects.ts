import { Series } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Note } from "rpp-kit";

import type { TrackSeries } from "#/song/index.ts";

/** @hime5 rpp-kit-demo.note-rects.min-width */
const MIN_WIDTH = 0.05;

/** @hime5 rpp-kit-demo.note-rects.row */
const ROW = 1;

/**
 * @hime5 rpp-kit-demo.note-rects.lane-notes
 * @stability experimental
 */
export type LaneNotes = Readonly<{
  notes: readonly Note[];
  low: number;
  span: number;
  series: TrackSeries;
}>;

/** @stability experimental */
export const noteRects = <Msg>(
  html: Html.H<Msg>,
  { notes, low, span, series }: LaneNotes,
): Html.SvgElement<Msg, never, SVGGElement, "g"> =>
  html.g.children(
    pipe(
      notes,
      Arr.map((note) =>
        Series(html.rect, { series })
          .key(`${String(note.start)}-${String(note.pitch)}`)
          .attr("height", String(ROW))
          .attr("width", String(Math.max(note.duration, MIN_WIDTH)))
          .attr("x", String(note.start))
          .attr("y", String(span - (note.pitch - low) - ROW)),
      ),
    ),
  );
