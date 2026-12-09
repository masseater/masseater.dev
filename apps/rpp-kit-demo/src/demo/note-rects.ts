import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Note } from "rpp-kit";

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
  fill: string;
}>;

/** @stability experimental */
export const noteRects = <Msg>(
  html: Html.H<Msg>,
  { notes, low, span, fill }: LaneNotes,
): Html.SvgElement<Msg, never, SVGGElement, "g"> =>
  html.g.children(
    pipe(
      notes,
      Arr.map((note) =>
        html.rect
          .key(`${String(note.start)}-${String(note.pitch)}`)
          .class(fill)
          .attr("height", String(ROW))
          .attr("width", String(Math.max(note.duration, MIN_WIDTH)))
          .attr("x", String(note.start))
          .attr("y", String(span - (note.pitch - low) - ROW)),
      ),
    ),
  );
