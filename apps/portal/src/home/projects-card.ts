import { verbatim } from "@masseater.dev/plover";
import { Cluster, Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  const link = Link(html, { href: AppRoute.print(route), tone: Tone.primary });
  return Text(
    Cluster(html.li.key(project.project), {
      gap: "sm",
      align: "baseline",
      nowrap: true,
      padding: "xs",
    }),
    {
      size: "sm",
    },
  ).children(
    Text(link, { truncate: true }).attr("translate", "no").children(verbatim(project.project)),
    Text(html.span, { size: "xs", quiet: true, numeric: true }).children(meta),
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
