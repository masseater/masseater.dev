import { verbatim } from "@masseater.dev/plover";
import {
  Float,
  Link,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableRow,
  TableRowHead,
  Tone,
} from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { InfoboxRow } from "#/article/index.ts";

const valueOf = <Msg>(html: Html.H<Msg>, row: InfoboxRow): View.Children<Msg, never> =>
  Option.match(Option.fromUndefinedOr(row.href), {
    onNone: () => [verbatim(row.value)],
    onSome: (href) => [
      Link(html, { href, external: true, tone: Tone.primary }).children(verbatim(row.value)),
    ],
  });

const line = <Msg>(html: Html.H<Msg>, row: InfoboxRow): View.Content<Msg, never> =>
  TableRow(html)
    .key(row.label)
    .children(
      TableRowHead(html).children(verbatim(row.label)),
      TableCell(html).children(...valueOf(html, row)),
    );

/** @stability experimental */
export const Infobox = <Msg>({
  html,
  title,
  rows,
}: Readonly<{ html: Html.H<Msg>; title: string; rows: readonly InfoboxRow[] }>): View.Children<
  Msg,
  never
> =>
  pipe(
    Arr.of(rows),
    Arr.filter(Arr.isReadonlyArrayNonEmpty),
    Arr.map((found) =>
      Float(html.div).children(
        Table(html, {
          label: verbatim(title),
          children: [
            TableCaption(html).children(verbatim(title)),
            TableBody(html).children(
              pipe(
                found,
                Arr.map((row) => line(html, row)),
              ),
            ),
          ],
        }),
      ),
    ),
  );
