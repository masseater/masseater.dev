import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { InfoboxRow } from "#/article/index.ts";

const valueOf = <Msg>(html: Html.H<Msg>, row: InfoboxRow): View.Children<Msg, never> =>
  Option.match(Option.fromUndefinedOr(row.href), {
    onNone: () => [verbatim(row.value)],
    onSome: (href) => [
      html.a
        .class("text-wiki-link hover:underline")
        .attrs({ href, rel: "noreferrer", target: "_blank" })
        .children(verbatim(row.value)),
    ],
  });

const line = <Msg>(html: Html.H<Msg>, row: InfoboxRow): HtmlElement<Msg, "tr"> =>
  html.tr
    .key(row.label)
    .class("align-top")
    .children(
      html.th
        .class("w-1/3 px-2 py-1 text-start font-bold")
        .attrs({ scope: "row" })
        .children(verbatim(row.label)),
      html.td.class("px-2 py-1 break-words").children(...valueOf(html, row)),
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
    Arr.map((found) => {
      const lines = pipe(
        found,
        Arr.map((row) => line(html, row)),
      );
      return html.table
        .class(
          "bg-wiki-surface border-wiki-border mb-4 w-full border text-sm md:float-end md:ms-6 md:w-80",
        )
        .children(
          html.caption.class("pb-1 text-base font-bold").children(verbatim(title)),
          html.tbody.children(lines),
        );
    }),
  );
