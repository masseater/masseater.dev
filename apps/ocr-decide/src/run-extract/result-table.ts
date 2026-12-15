import {
  Table,
  TableBody,
  TableCell,
  TableRow,
  TableRowHead,
  Text,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { Line } from "#/extraction/index.ts";
import { messages } from "#/messages.ts";

const ResultRow = <Msg>(html: Html.H<Msg>, { label, value }: Line): HtmlElement<Msg, "tr"> =>
  TableRow(html)
    .key(label)
    .children(
      Text(TableRowHead(html), { quiet: true }).children(label),
      TableCell(html).children(value),
    );

/** @stability experimental */
export const ResultTable = <Msg>({
  html,
  lines,
}: Readonly<{ html: Html.H<Msg>; lines: readonly Line[] }>): HtmlElement<Msg, "div"> => {
  const rows = pipe(
    lines,
    Arr.map((line) => ResultRow(html, line)),
  );
  return Table(html, {
    label: messages.text("result"),
    children: [TableBody(html).children(rows)],
  });
};
