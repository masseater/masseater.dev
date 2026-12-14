import { Schema } from "effect";
import { Html } from "effect/ui/html";

import { foundHead, personMeta } from "#/catalog-views/index.ts";
import { RevealMessage } from "#/model/index.ts";
import { ReadPerson } from "#/read-catalog/index.ts";
import { REVEAL_STEP, revealMore } from "#/revealed.ts";
import { AppRoute } from "#/routes/index.ts";
import { LoadedFound, PageSections } from "#/ui/index.ts";

import { PersonCredits } from "./credit-row.ts";
import { PersonHeader } from "./person-header.ts";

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
          PersonHeader(html, person),
          PersonCredits(html, { person, count: model.shown }),
        ),
    }),
});
