import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Split, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Number as Num, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Note, Track } from "rpp-kit";

import { messages } from "#/messages.ts";
import { TimeCursor } from "#/play-song/index.ts";
import { seriesOf, song } from "#/song/index.ts";

import { noteRects } from "./note-rects.ts";
import type { LaneNotes } from "./note-rects.ts";

/** @hime5 rpp-kit-demo.lane.height */
const HEIGHT = "40";

/** @hime5 rpp-kit-demo.lane.row */
const ROW = 1;

const notesOf = (track: Track): readonly Note[] =>
  pipe(
    track.items,
    Arr.flatMap((item) => {
      if (item.source.kind === "midi") {
        return item.source.notes;
      }
      return [];
    }),
  );

const laneNotesOf = (track: Track): Option.Option<LaneNotes> => {
  const notes = notesOf(track);
  if (!Arr.isReadonlyArrayNonEmpty(notes)) {
    return Option.none();
  }
  const pitches = pipe(
    notes,
    Arr.map((note) => note.pitch),
  );
  const low = Arr.min(pitches, Num.Order);
  const span = Math.max(ROW, Arr.max(pitches, Num.Order) - low + ROW);
  return Option.some({ notes, low, span, series: seriesOf(track.index) });
};

/** @hime5 rpp-kit-demo.lane.lanes */
const LANES = pipe(
  song.tracks,
  Arr.map((track) => ({ track, notes: laneNotesOf(track) })),
);

const LaneLabel = <Msg>({
  html,
  name,
  detail,
}: Readonly<{ html: Html.H<Msg>; name: string; detail: LocalizedText }>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "none", padding: "xs" }).children(
    Text(html.div, { size: "xs", bold: true }).children(verbatim(name)),
    Text(html.div, { size: "xs", quiet: true }).children(detail),
  );

const NoteLane = <Msg>({
  html,
  notes,
  position,
}: Readonly<{ html: Html.H<Msg>; notes: LaneNotes; position: number }>): Html.SvgElement<
  Msg,
  never,
  SVGSVGElement,
  "svg"
> =>
  html.svg
    .attr("aria-hidden", "true")
    .attr("width", "100%")
    .attr("height", HEIGHT)
    .attr("preserveAspectRatio", "none")
    .attr("viewBox", `0 0 ${String(song.length)} ${String(notes.span)}`)
    .children(html.lazy(noteRects, notes), TimeCursor({ html, position }));

const Lane = <Msg>({
  html,
  track,
  notes,
  position,
}: Readonly<{
  html: Html.H<Msg>;
  track: Track;
  notes: Option.Option<LaneNotes>;
  position: number;
}>): HtmlElement<Msg, "li"> =>
  Split(html.li, { width: "xs", gap: "none" })
    .key(track.guid)
    .children(
      Option.match(notes, {
        onNone: () => [LaneLabel({ html, name: track.name, detail: verbatim("") })],
        onSome: (laneNotes) => [
          LaneLabel({
            html,
            name: track.name,
            detail: messages.text("notes", { count: laneNotes.notes.length }),
          }),
          NoteLane({ html, notes: laneNotes, position }),
        ],
      }),
    );

/** @stability experimental */
export const Lanes = <Msg>({
  html,
  position,
}: Readonly<{ html: Html.H<Msg>; position: number }>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    LANES,
    Arr.map(({ track, notes }) => Lane({ html, track, notes, position })),
  );
