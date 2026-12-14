import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Summary } from "@ocr-decide/measurements/schema";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { keyOf, wayOf } from "#/measurements/summary.ts";
import { tablesOf } from "#/measurements/tables.ts";
import { messages } from "#/messages.ts";
import { ValueTable } from "#/ui/index.ts";

/** @stability experimental */
export const SummaryTables = <Msg>({
  html,
  summary,
}: Readonly<{ html: Html.H<Msg>; summary: Summary }>): readonly HtmlElement<Msg, "section">[] =>
  pipe(
    tablesOf(summary),
    Arr.map(({ id, title, columns }) =>
      ValueTable({
        html,
        id,
        title,
        corner: messages.text("measurementsWay"),
        rows: summary.runs,
        columns,
        rowKey: keyOf,
        rowLabel: wayOf,
      }),
    ),
  );
