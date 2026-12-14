import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Number as Num, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";
import type { Note, Track } from "rpp-kit";

import { messages } from "#/messages.ts";
import { TimeCursor } from "#/play-song/index.ts";
import { fillOf, song } from "#/song/index.ts";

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
  return Option.some({ notes, low, span, fill: fillOf(track.index) });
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
  html.div
    .class("w-20 shrink-0 py-2 pe-2 text-xs font-medium sm:w-28")
    .children(
      html.div.children(verbatim(name)),
      html.div.class("text-muted-foreground font-normal").children(detail),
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
    .class("block min-w-0 flex-1")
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
}>): HtmlElement<Msg, "div"> =>
  html.div
    .key(track.guid)
    .class("border-border flex items-stretch border-t")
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
}: Readonly<{ html: Html.H<Msg>; position: number }>): readonly HtmlElement<Msg, "div">[] =>
  pipe(
    LANES,
    Arr.map(({ track, notes }) => Lane({ html, track, notes, position })),
  );
