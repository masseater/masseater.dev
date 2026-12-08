import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Order, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { dayOf, shownTime, sortKey } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { RowList, Section } from "#/shared/ui/index.ts";
import type { ProjectValue } from "#/shared/watashi/index.ts";

/** @hime5 portal.projects-card.text */
const TEXT = {
  projects: "作業中のプロジェクト",
  memos: "メモ",
  latest: "更新",
} as const;

/** @hime5 portal.projects-card.projects-shown */
const PROJECTS_SHOWN = 6;

const ProjectLine = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ProjectValue }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Memos({ search: { project: project.project } });
  const meta = `${TEXT.memos} ${String(project.memos)} ・ ${TEXT.latest} ${dayOf(shownTime(project.updatedAt))}`;
  return html.li
    .key(project.project)
    .class("flex items-baseline gap-3 py-2 text-sm")
    .children(
      RouteLink({ html, routes: AppRoute, route })
        .class("text-link min-w-0 flex-1 truncate underline underline-offset-3")
        .children(project.project),
      html.span.class("text-muted-foreground shrink-0 text-xs tabular-nums").children(meta),
    );
};

const projectLines = <Msg>({
  html,
  projects,
}: Readonly<{
  html: Html.H<Msg>;
  projects: readonly ProjectValue[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    projects,
    Arr.sortWith((project) => sortKey(project.updatedAt), Order.flip(Order.String)),
    Arr.take(PROJECTS_SHOWN),
    Arr.map((project) => ProjectLine({ html, project })),
  );

/** @stability experimental */
export const ProjectsCard = <Msg>({
  html,
  projects,
}: Readonly<{
  html: Html.H<Msg>;
  projects: readonly ProjectValue[];
}>): HtmlElement<Msg, "section"> => {
  const list = RowList({ html, label: TEXT.projects }).children(projectLines({ html, projects }));
  return Section({ html, title: TEXT.projects, children: [list] });
};
