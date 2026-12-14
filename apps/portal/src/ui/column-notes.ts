import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/**
 * @hime5 portal.ui.column-notes.column-note
 * @stability experimental
 */
export type ColumnNote = Readonly<{ key: string; lines: readonly LocalizedText[] }>;

/** @hime5 portal.column-notes.focusable */
const FOCUSABLE = "0";

const linesOf = <Msg>({
  html,
  lines,
}: Readonly<{ html: Html.H<Msg>; lines: readonly LocalizedText[] }>): readonly HtmlElement<
  Msg,
  "p"
>[] =>
  pipe(
    lines,
    Arr.map((line, index) => html.p.key(String(index)).class("first:font-bold").children(line)),
  );

const Note = <Msg>({
  html,
  note,
}: Readonly<{ html: Html.H<Msg>; note: ColumnNote }>): HtmlElement<Msg, "div"> =>
  html.div
    .key(note.key)
    .class(
      "group hover:bg-foreground/5 focus-visible:bg-foreground/5 focus-visible:ring-ring relative flex-1 rounded-sm outline-hidden focus-visible:ring-2",
    )
    .attrs({ tabindex: FOCUSABLE, role: "img", "aria-label": Arr.join(note.lines, " ") })
    .children(
      html.div
        .class(
          "bg-popover text-popover-foreground pointer-events-none invisible absolute top-1 start-1/2 z-10 -translate-x-1/2 rtl:translate-x-1/2 rounded-md border px-2 py-1 text-xs whitespace-nowrap tabular-nums shadow-sm group-hover:visible group-focus-visible:visible",
        )
        .attr("aria-hidden", "true")
        .children(linesOf({ html, lines: note.lines })),
    );

/** @stability experimental */
export const ColumnNotes = <Msg>({
  html,
  notes,
  inset,
}: Readonly<{
  html: Html.H<Msg>;
  notes: readonly ColumnNote[];
  inset: string;
}>): HtmlElement<Msg, "div"> =>
  html.div.class("absolute inset-y-0 flex", inset).children(
    pipe(
      notes,
      Arr.map((note) => Note({ html, note })),
    ),
  );
