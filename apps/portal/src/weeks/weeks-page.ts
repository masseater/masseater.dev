import type { LocalizedText } from "@masseater.dev/plover";
import { formatDateTime, verbatim } from "@masseater.dev/plover";
import {
  Button,
  Cluster,
  Disclosure,
  DisclosureSummary,
  Heading,
  Input,
  Page,
  SearchForm,
  Split,
  Stack,
  Text,
} from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import type { ViewNode } from "@masseater.dev/watashi-protocol";
import { Array as Arr, DateTime, Option, Schema, pipe } from "effect";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import { Loaded, SearchField, SelectField, messages } from "#/ui/index.ts";
import type { Choice } from "#/ui/index.ts";
import { ReadWeeks, ViewNodes } from "#/watashi/index.ts";
import type { MemoValue } from "#/watashi/index.ts";
import { monthsOf, projectsOf } from "#/weeks/weeks.ts";
import type { MonthValue, WeekValue, WeeksSearchValue } from "#/weeks/weeks.ts";

/** @hime5 portal.weeks-page.action */
const ACTION = AppRoute.print(AppRoute.Weeks({ search: {} }));

/** @hime5 portal.weeks-page.separator */
const SEPARATOR = " ／ ";

const isBody = (node: ViewNode): boolean => node.type !== "Headline";

const nodesOf = (memo: MemoValue, headless: boolean): readonly ViewNode[] =>
  pipe(
    Option.fromUndefinedOr(memo.view),
    Option.map(Arr.filter((node: ViewNode) => !headless || isBody(node))),
    Option.getOrElse((): readonly ViewNode[] => [{ type: "Text", text: memo.content }]),
  );

const WeekBody = <Msg>({
  html,
  memos,
  headless,
}: Readonly<{
  html: Html.H<Msg>;
  memos: readonly MemoValue[];
  headless: boolean;
}>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "lg" }).children(
    pipe(
      memos,
      Arr.map((memo) =>
        Stack(html.div.key(memo.ref), { gap: "xs" }).children(
          ViewNodes({ html, nodes: nodesOf(memo, headless) }),
        ),
      ),
    ),
  );

const WeekContent = <Msg>({
  html,
  week,
}: Readonly<{ html: Html.H<Msg>; week: WeekValue }>): View.Content<Msg> => {
  if (week.recent) {
    return WeekBody({ html, memos: week.memos, headless: false });
  }
  const summary = pipe(
    week.memos,
    Arr.map((memo) => memo.description),
    Arr.join(SEPARATOR),
  );
  const body = WeekBody({ html, memos: week.memos, headless: true });
  return Disclosure(html).children(
    Text(DisclosureSummary(html), { bold: true }).children(verbatim(summary)),
    body,
  );
};

const WeekArticle = <Msg>({
  html,
  week,
}: Readonly<{ html: Html.H<Msg>; week: WeekValue }>): HtmlElement<Msg, "article"> =>
  Split(html.article.key(week.start), { gap: "lg", width: "xs" })
    .attr("id", week.start)
    .children(
      Text(html.p, { quiet: true, bold: true, numeric: true }).children(verbatim(week.label)),
      WeekContent({ html, week }),
    );

const monthHeading = (key: string): LocalizedText =>
  pipe(
    DateTime.make(`${key}-01T00:00:00Z`),
    Option.match({
      onNone: () => verbatim(key),
      onSome: (first) => formatDateTime(first, { timeZone: "UTC", year: "numeric", month: "long" }),
    }),
  );

const MonthGroup = <Msg>({
  html,
  month,
}: Readonly<{ html: Html.H<Msg>; month: MonthValue }>): HtmlElement<Msg, "section"> =>
  Stack(html.section.key(month.key), { gap: "lg" })
    .attr("aria-label", monthHeading(month.key))
    .children(
      Text<HeadingElement<Msg>>(Heading(html, { level: 2, size: "sm" }), { quiet: true }).children(
        monthHeading(month.key),
      ),
      ...pipe(
        month.weeks,
        Arr.map((week) => WeekArticle({ html, week })),
      ),
    );

const choicesOf = (projects: readonly string[]): readonly Choice[] =>
  pipe(
    projects,
    Arr.map((project) => ({ value: project, label: verbatim(project) })),
  );

const Toolbar = <Msg>({
  html,
  projects,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  projects: readonly string[];
  search: WeeksSearchValue;
}>): HtmlElement<Msg, "div"> => {
  const select = SelectField({
    html,
    all: messages.text("weeksPageAll"),
    choices: choicesOf(projects),
    label: messages.text("weeksPageProject"),
    name: "project",
    value: search.project ?? "",
  });
  const apply = Button(html, { variant: "outline", props: { type: "submit" } }).children(
    messages.text("weeksPageApply"),
  );
  return Cluster(html.div, { gap: "md", align: "end" }).children(
    SearchField({
      html,
      action: ACTION,
      kept: { project: search.project },
      label: messages.text("weeksPageSearch"),
      value: search.keyword,
    }),
    Cluster(SearchForm(html, { action: ACTION }), { gap: "sm", align: "end" }).children(
      Input(html, { props: { value: search.keyword ?? "" } }).attrs({
        name: "keyword",
        type: "hidden",
      }),
      select,
      apply,
    ),
  );
};

const WeeksBody = <Msg>({
  html,
  memos,
  search,
}: Readonly<{
  html: Html.H<Msg>;
  memos: readonly MemoValue[];
  search: WeeksSearchValue;
}>): HtmlElement<Msg, "div"> => {
  const months = pipe(
    monthsOf(search)(memos),
    Arr.map((month) => MonthGroup({ html, month })),
  );
  return Stack(html.div, { gap: "lg" }).children(
    Toolbar({ html, projects: projectsOf(memos), search }),
    ...months,
  );
};

/** @stability experimental */
export const WeeksPage = Html.component({
  name: "WeeksPage",
  props: Schema.Struct({ route: AppRoute.subset(["Weeks"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { weeks: { query: ReadWeeks, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Page(html.div, { width: "md", padding: "none" }).children(
      Loaded({
        html,
        result: html.queries.weeks,
        onSuccess: ({ items }) =>
          WeeksBody({ html, memos: items, search: html.props.route.search }),
      }),
    ),
});
