import { Table, TableBody } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { SongDetail } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { Cell, Row } from "#/ui/index.ts";

/** @stability experimental */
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
            .children(
              Cell(html, "muted").children(verbatim(name)),
              Cell(html, "default").children(verbatim(value)),
            ),
        ),
      );
      return Table({
        html,
        label: messages.text("songFacts"),
        containerClass: "bg-card rounded-xl border",
        children: [TableBody(html).children(rows)],
      });
    }),
    Option.toArray,
  );
