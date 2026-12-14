import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Order, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { dayOf, shownTime, sortKey } from "#/model/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { RowList, Section } from "#/ui/index.ts";
import type { ProjectValue } from "#/watashi/index.ts";

/** @hime5 portal.projects-card.projects-shown */
const PROJECTS_SHOWN = 6;

const ProjectLine = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ProjectValue }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Memos({ search: { project: project.project } });
  const latest = verbatim(dayOf(shownTime(project.updatedAt)));
  const meta = messages.text("projectMeta", { memos: project.memos, latest });
  return html.li
    .key(project.project)
    .class("flex items-baseline gap-3 py-2 text-sm")
    .children(
      RouteLink({ html, routes: AppRoute, route })
        .class("text-link min-w-0 flex-1 truncate underline underline-offset-3")
        .attr("translate", "no")
        .children(verbatim(project.project)),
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
  const list = RowList({ html, label: messages.text("projectsCardProjects") }).children(
    projectLines({ html, projects }),
  );
  return Section({ html, title: messages.text("projectsCardProjects"), children: [list] });
};
