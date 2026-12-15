import type { LocalizedText } from "@masseater.dev/plover";
import { PlotColumn, PlotColumns, PlotTip, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement, PlotBox } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/**
 * @hime5 portal.ui.column-notes.column-note
 * @stability experimental
 */
export type ColumnNote = Readonly<{ key: string; lines: readonly LocalizedText[] }>;

const Note = <Msg>({
  html,
  note,
}: Readonly<{ html: Html.H<Msg>; note: ColumnNote }>): HtmlElement<Msg, "div"> => {
  const lines = pipe(
    note.lines,
    Arr.map((line, index) => html.p.key(String(index)).children(line)),
  );
  return PlotColumn(html.div.key(note.key), Arr.join(note.lines, " ")).children(
    Text(PlotTip(html.div), { size: "xs" }).children(lines),
  );
};

/** @stability experimental */
export const ColumnNotes = <Msg>({
  html,
  notes,
  box,
}: Readonly<{
  html: Html.H<Msg>;
  notes: readonly ColumnNote[];
  box?: PlotBox | undefined;
}>): HtmlElement<Msg, "div"> =>
  PlotColumns(html.div, { box }).children(
    pipe(
      notes,
      Arr.map((note) => Note({ html, note })),
    ),
  );
