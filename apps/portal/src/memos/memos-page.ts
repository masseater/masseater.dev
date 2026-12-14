import { formatNumber } from "@masseater.dev/plover";
import {
  Cluster,
  Link,
  SidebarGroup,
  SidebarItem,
  SidebarLabel,
  Split,
  Stack,
  Sticky,
  Surface,
  Text,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Predicate, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, CardHeader, Loaded, RowList, SearchField, currentOf } from "#/ui/index.ts";
import { MemoRow, ReadMemoProjects, ReadMemos } from "#/watashi/index.ts";
import type { MemoValue, ProjectValue } from "#/watashi/index.ts";

/** @hime5 portal.memos-page.action */
const ACTION = AppRoute.print(AppRoute.Memos({ search: {} }));

/** @hime5 portal.memos-page.no-project */
const NO_PROJECT = {} as const;

const CountBadge = <Msg>(
  html: Html.H<Msg>,
  count: Option.Option<number>,
): HtmlElement<Msg, "span"> | null =>
  pipe(
    count,
    Option.map((memos) =>
      Text(html.span, { size: "xs", quiet: true, numeric: true }).children(formatNumber(memos)),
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
  const link = Link(html, { href: AppRoute.print(AppRoute.Memos({ search })) });
  return html.li.key(label).children(
    SidebarItem(Cluster(link, { justify: "between", nowrap: true }))
      .attr("aria-current", currentOf(current))
      .children(SidebarLabel(html.span).children(label), CountBadge(html, count)),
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
  const items = SidebarGroup(html.ul).children(all, ...projectItems({ html, projects, active }));
  return Stack(Sticky(Surface(html.nav, { padding: "sm" })), { gap: "xs" })
    .attr("aria-label", messages.text("memosPageProjects"))
    .children(
      Text(html.p, { size: "xs", quiet: true, bold: true }).children(
        messages.text("memosPageProjects"),
      ),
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
    return Split(html.div, { gap: "lg", width: "sm" }).children(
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
