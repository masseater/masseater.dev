import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Schema, pipe } from "effect";

import { filterPeople } from "#/entities/catalog/index.ts";
import type { PersonSummary } from "#/entities/catalog/index.ts";
import { PersonLink } from "#/entities/person/index.ts";
import { ReadPeople } from "#/features/read-catalog/index.ts";
import { REVEAL_STEP, revealMore } from "#/shared/lib/revealed.ts";
import { ListMessage, ListModel, searchingFor } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Cell, DataTable, FilteredList, PageTitle, Row } from "#/shared/ui/index.ts";
import type { HtmlRow } from "#/shared/ui/index.ts";

const TITLE = "担当者";
const DESCRIPTION = "パートを担当した人の一覧です。";
const FILTER_LABEL = "名前・別名義";
const HEADINGS = ["名前", "担当パート"];

const personRow = <Msg>(html: Html.H<Msg>, person: PersonSummary): HtmlRow<Msg> =>
  Row(html)
    .key(person.id.toString())
    .children(
      Cell(html, "default").children(PersonLink(html, person)),
      Cell(html, "count").children(`${person.creditCount.toString()} パート`),
    );

const peopleTable = <Msg>(
  html: Html.H<Msg>,
  people: readonly PersonSummary[],
): HtmlElement<Msg, "section"> => {
  const rows = pipe(
    people,
    Arr.map((person) => personRow(html, person)),
  );
  return DataTable(html, { label: TITLE, headings: HEADINGS, rows });
};

/** @stability experimental */
export const PeoplePage = Html.component({
  name: "PeoplePage",
  props: Schema.Struct({ route: AppRoute.subset(["People"]) }),
  model: ListModel,
  message: ListMessage,
  queries: { people: { query: ReadPeople, args: () => ({}) } },
}).make({
  init: () => ({ shown: REVEAL_STEP }),
  update: {
    ReachedEnd: (step) => step.evolve({ shown: revealMore }),
    TypedKeyword: (step, { keyword }) =>
      step.evolve({ shown: () => REVEAL_STEP }).run(searchingFor(step.props.route, keyword)),
    SubmittedKeyword: (step) => step.model,
  },
  view: (html, model) => {
    const { search } = html.props.route;
    const list = FilteredList(html, {
      label: FILTER_LABEL,
      keyword: search.keyword,
      result: html.queries.people,
      filter: filterPeople(search),
      shown: model.shown,
      render: (people) => peopleTable(html, people),
    });
    return html.div
      .class("flex flex-col gap-6")
      .children(PageTitle(html, { title: TITLE, description: DESCRIPTION }), list);
  },
});
