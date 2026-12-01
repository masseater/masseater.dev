import type { Html } from "@effect/ui/html";
import { Table, TableBody } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import type { SongDetail } from "#/entities/catalog/index.ts";
import { Cell, Row } from "#/shared/ui/index.ts";

const LABEL = "原曲情報";

/**
 * The free-form facts of a song as a name and value table, shown only when it has any.
 *
 * @stability experimental
 */
export const SongFacts = <Msg>(
  html: Html.H<Msg>,
  facts: SongDetail["facts"],
): readonly HtmlElement<Msg, "section">[] =>
  pipe(
    Option.liftPredicate(facts, Arr.isReadonlyArrayNonEmpty),
    Option.map((shown) => {
      const rows = pipe(
        shown,
        Arr.map(({ name, value }) =>
          Row(html)
            .key(name)
            .children(Cell(html, "muted").children(name), Cell(html, "default").children(value)),
        ),
      );
      return Table({
        html,
        label: LABEL,
        containerClass: "bg-card rounded-xl border",
        children: [TableBody(html).children(rows)],
      });
    }),
    Option.toArray,
  );
