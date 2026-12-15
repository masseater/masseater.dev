import { plain, verbatim } from "@masseater.dev/plover";
import { Cluster, Gutter, Heading, Link, List, Split, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, sectionMeta } from "#/config/index.ts";
import { entryPath } from "#/entry/index.ts";
import { TagFilter, tagCounts, withTag } from "#/filter-by-tag/index.ts";
import { messages } from "#/messages.ts";
import { listedProjects } from "#/projects/listed-projects.ts";
import type { ListedProject } from "#/projects/listed-projects.ts";
import { TagList } from "#/ui/index.ts";

const hrefOf = (tag: Option.Option<string>): string =>
  AppRoute.print(AppRoute.Projects({ search: { tag: Option.getOrUndefined(tag) } }));

const ProjectMeta = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ListedProject }>): HtmlElement<Msg, "div"> => {
  const blogs = pipe(
    project.blogs,
    Arr.map((blog) =>
      Link(html, { href: entryPath(blog), quiet: true })
        .key(blog.slug)
        .children(messages.text("blogLink")),
    ),
  );
  const links = pipe(
    project.links,
    Arr.map((link) =>
      Link(html, { href: link.href, quiet: true }).key(link.href).children(verbatim(link.label)),
    ),
  );
  return Text(Cluster(html.div, { gap: "md" }), { size: "xs", quiet: true, caps: true }).children(
    TagList({ html, tags: project.tags }),
    ...blogs,
    ...links,
  );
};

const ProjectItem = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ListedProject }>): HtmlElement<Msg, "li"> => {
  const link = Link(html, { href: project.href, quiet: true });
  const description = Text(html.p, { size: "sm", quiet: true }).children(
    verbatim(project.description),
  );
  return Split(html.li.key(project.href), { width: "md", gap: "lg" }).children(
    Text(link, { size: "xl", display: true }).children(verbatim(project.name)),
    Stack(html.div, { gap: "sm" }).children(description, ProjectMeta({ html, project })),
  );
};

const projectsView = <Msg>({
  html,
  tag,
}: Readonly<{ html: Html.H<Msg>; tag: Option.Option<string> }>): HtmlElement<Msg, "div"> => {
  const items = pipe(
    withTag(tag)(listedProjects),
    Arr.map((project) => ProjectItem({ html, project })),
  );
  return Gutter(html.div).children(
    Heading(html, { level: 1, hidden: true }).children(verbatim(sectionMeta.projects.title)),
    TagFilter({ html, activeTag: tag, counts: tagCounts(listedProjects), hrefOf }),
    List(html.ul, { gap: "lg", divided: true }).children(items),
  );
};

/** @stability experimental */
export const ProjectsPage = plain(
  "ProjectsPage",
  Schema.Struct({ tag: Schema.optional(Schema.String) }),
  (html, { tag }) => projectsView({ html, tag: Option.fromUndefinedOr(tag) }),
);
