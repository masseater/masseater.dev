import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { foundHead, personMeta } from "#/shared/catalog-views/index.ts";
import type { PersonDetail } from "#/shared/catalog-views/index.ts";
import { REVEAL_STEP, revealed, revealMore } from "#/shared/lib/revealed.ts";
import { RevealMessage } from "#/shared/model/index.ts";
import { ReadPerson } from "#/shared/read-catalog/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { DataTable, LoadedFound, MoreRows, PageSections, Titled } from "#/shared/ui/index.ts";

import { creditRow } from "./credit-row.ts";

/** @hime5 med-db.person-page.kicker */
const KICKER = "✎ 担当者";

/** @hime5 med-db.person-page.credits */
const CREDITS = "担当したパート";

/** @hime5 med-db.person-page.headings */
const HEADINGS = ["メドレー", "No.", "曲", "担当"];

type RevealMsg = typeof RevealMessage.Type;

const aliasLine = <Msg>(
  html: Html.H<Msg>,
  person: PersonDetail,
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Option.liftPredicate(person.aliases, Arr.isReadonlyArrayNonEmpty),
    Option.map((aliases) => `別名義: ${Arr.join(aliases, "、")}`),
    Option.map((text) => html.p.class("text-muted-foreground text-sm").children(text)),
    Option.toArray,
  );

const header = <Msg>(html: Html.H<Msg>, person: PersonDetail): HtmlElement<Msg, "header"> =>
  html.header
    .class("bg-screen flex flex-col items-start gap-3 rounded-xl border p-6")
    .children(
      html.span.class("text-comment-pink text-sm font-bold").children(KICKER),
      html.h1.class("font-display text-3xl sm:text-4xl").children(person.name),
      aliasLine(html, person),
    );

const credits = (
  html: Html.H<RevealMsg>,
  { person, count }: Readonly<{ person: PersonDetail; count: number }>,
): HtmlElement<RevealMsg, "section"> => {
  const { shown, hasMore } = revealed(person.credits, count);
  const rows = pipe(
    shown,
    Arr.map((credit) => creditRow(html, credit)),
  );
  const more = MoreRows(html, { shown: count, hasMore, reached: RevealMessage.ReachedEnd() });
  const table = DataTable(html, { label: CREDITS, headings: HEADINGS, rows });
  return Titled(html, { title: CREDITS, count: person.credits.length }, [table, ...more]);
};

/** @stability experimental */
export const PersonPage = Html.component({
  name: "PersonPage",
  props: Schema.Struct({ route: AppRoute.subset(["Person"]) }),
  model: Schema.Struct({ shown: Schema.Int }),
  message: RevealMessage,
  queries: { person: { query: ReadPerson, args: ({ props }) => ({ id: props.route.params.id }) } },
}).make({
  init: () => ({ shown: REVEAL_STEP }),
  update: { ReachedEnd: (step) => step.evolve({ shown: revealMore }) },
  head: ({ queries }) => foundHead(queries.person, personMeta),
  view: (html, model) =>
    LoadedFound(html, {
      result: html.queries.person,
      shown: (person) =>
        PageSections(html).children(
          header(html, person),
          credits(html, { person, count: model.shown }),
        ),
    }),
});
