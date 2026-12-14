import { Button } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { formatDateTime, verbatim } from "@masseater.dev/plover";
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
  html.div.class("flex min-w-0 flex-col gap-5").children(
    pipe(
      memos,
      Arr.map((memo) =>
        html.div
          .key(memo.ref)
          .class("flex min-w-0 flex-col gap-1.5")
          .children(ViewNodes({ html, nodes: nodesOf(memo, headless) })),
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
  return html.details
    .class("min-w-0")
    .children(
      html.summary
        .class("hover:bg-accent -mx-2 cursor-pointer rounded-md px-2 font-bold")
        .children(summary),
      html.div.class("mt-3").children(body),
    );
};

const WeekArticle = <Msg>({
  html,
  week,
}: Readonly<{ html: Html.H<Msg>; week: WeekValue }>): HtmlElement<Msg, "article"> =>
  html.article
    .key(week.start)
    .class("flex gap-5")
    .attr("id", week.start)
    .children(
      html.p
        .class("text-muted-foreground w-24 shrink-0 pt-0.5 font-bold tabular-nums")
        .children(verbatim(week.label)),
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
  html.section
    .key(month.key)
    .class("flex flex-col gap-6")
    .attr("aria-label", monthHeading(month.key))
    .children(
      html.h2
        .class("text-muted-foreground border-b pb-1 text-sm font-bold")
        .children(monthHeading(month.key)),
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
  const apply = Button({ html, variant: "outline" })
    .attr("type", "submit")
    .children(messages.text("weeksPageApply"));
  return html.div.class("flex flex-wrap items-end gap-3").children(
    SearchField({
      html,
      action: ACTION,
      kept: { project: search.project },
      label: messages.text("weeksPageSearch"),
      value: search.keyword,
    }),
    html.form
      .class("flex items-end gap-2")
      .attrs({ action: ACTION, method: "get" })
      .children(
        html.input.attrs({ name: "keyword", type: "hidden", value: search.keyword ?? "" }),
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
  return html.div
    .class("flex flex-col gap-6")
    .children(Toolbar({ html, projects: projectsOf(memos), search }), ...months);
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
    html.div.class("flex max-w-3xl flex-col gap-6").children(
      Loaded({
        html,
        result: html.queries.weeks,
        onSuccess: ({ items }) =>
          WeeksBody({ html, memos: items, search: html.props.route.search }),
      }),
    ),
});
