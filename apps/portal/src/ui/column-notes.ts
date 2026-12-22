import type { verbatim } from "@r_masseater/plover";
import { PlotColumn, PlotColumns, PlotTip, Text } from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

type PlotBox = NonNullable<NonNullable<Parameters<typeof PlotColumns>[1]>["box"]>;

/**
 * @hime5 portal.ui.column-notes.column-note
 * @stability experimental
 */
export type ColumnNote = Readonly<{ key: string; lines: readonly LocalizedText[] }>;

const Note = <Msg>({
  html,
  note,
}: Readonly<{ html: Html.H<Msg>; note: ColumnNote }>): ReturnType<Html.H<Msg>["div"]["attr"]> => {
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
}>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  PlotColumns(html.div, { box }).children(
    pipe(
      notes,
      Arr.map((note) => Note({ html, note })),
    ),
  );
