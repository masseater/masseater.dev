import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatNumber } from "@masseater.dev/plover";
import { Array as Arr, Option, Predicate, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, CardHeader, Loaded, RowList, SearchField, currentOf } from "#/ui/index.ts";
import { MemoRow, ReadMemoProjects, ReadMemos } from "#/watashi/index.ts";
import type { MemoValue, ProjectValue } from "#/watashi/index.ts";

/** @hime5 portal.memos-page.action */
const ACTION = AppRoute.print(AppRoute.Memos({ search: {} }));

/** @hime5 portal.memos-page.pill */
const PILL =
  "hover:bg-solid-gray-50 aria-[current=page]:bg-key-50 aria-[current=page]:text-key-900 aria-[current=page]:font-bold flex items-baseline justify-between gap-3 rounded-md px-3 py-2 text-sm";

/** @hime5 portal.memos-page.no-project */
const NO_PROJECT = {} as const;

const CountBadge = <Msg>(
  html: Html.H<Msg>,
  count: Option.Option<number>,
): HtmlElement<Msg, "span"> | null =>
  pipe(
    count,
    Option.map((memos) =>
      html.span.class("text-muted-foreground text-xs tabular-nums").children(formatNumber(memos)),
    ),
    Option.getOrNull,
  );

const ProjectItem = <Msg>({
  html,
  label,
  search,
  count,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  search: Readonly<{ project?: string }>;
  count: Option.Option<number>;
  current: boolean;
}>): HtmlElement<Msg, "li"> => {
  const link = RouteLink({ html, routes: AppRoute, route: AppRoute.Memos({ search }) });
  return html.li
    .key(label)
    .children(
      link
        .class(PILL)
        .attr("aria-current", currentOf(current))
        .children(label, CountBadge(html, count)),
    );
};

const projectItems = <Msg>({
  html,
  projects,
  active,
}: Readonly<{
  html: Html.H<Msg>;
  projects: readonly ProjectValue[];
  active: string | undefined;
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    projects,
    Arr.map((project) =>
      ProjectItem({
        html,
        label: project.project,
        search: { project: project.project },
        count: Option.some(project.memos),
        current: project.project === active,
      }),
    ),
  );

const ProjectList = <Msg>({
  html,
  projects,
  active,
}: Readonly<{
  html: Html.H<Msg>;
  projects: readonly ProjectValue[];
  active: string | undefined;
}>): HtmlElement<Msg, "nav"> => {
  const all = ProjectItem({
    html,
    label: messages.text("memosPageAll"),
    search: NO_PROJECT,
    count: Option.none(),
    current: Predicate.isUndefined(active),
  });
  const items = html.ul
    .class("flex flex-col gap-0.5")
    .children(all, ...projectItems({ html, projects, active }));
  return html.nav
    .class("bg-card flex flex-col gap-2 rounded-xl border p-3 lg:sticky lg:top-20")
    .attr("aria-label", messages.text("memosPageProjects"))
    .children(
      html.p
        .class("text-muted-foreground px-3 pt-1 text-xs font-bold")
        .children(messages.text("memosPageProjects")),
      items,
    );
};

const MemoList = <Msg>({
  html,
  items,
}: Readonly<{ html: Html.H<Msg>; items: readonly MemoValue[] }>): HtmlElement<Msg, "ul"> =>
  RowList({ html, label: messages.text("memosPageList") }).children(
    pipe(
      items,
      Arr.map((memo) => MemoRow({ html, memo })),
    ),
  );

/** @stability experimental */
export const MemosPage = Html.component({
  name: "MemosPage",
  props: Schema.Struct({ route: AppRoute.subset(["Memos"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    projects: { query: ReadMemoProjects, args: () => ({}) },
    memos: {
      query: ReadMemos,
      args: ({ props }) => ({
        project: props.route.search.project,
        keyword: props.route.search.keyword,
      }),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { project, keyword } = html.props.route.search;
    const search = SearchField({
      html,
      action: ACTION,
      kept: { project },
      label: messages.text("memosPageSearch"),
      value: keyword,
    });
    const header = CardHeader({
      html,
      title: messages.text("memosPageList"),
    }).children(search);
    return html.div.class("lg:grid-cols-memos grid items-start gap-5").children(
      Loaded({
        html,
        result: html.queries.projects,
        onSuccess: ({ projects }) => ProjectList({ html, projects, active: project }),
      }),
      Card(html).children(
        header,
        Loaded({
          html,
          result: html.queries.memos,
          onSuccess: ({ items }) => MemoList({ html, items }),
        }),
      ),
    );
  },
});
