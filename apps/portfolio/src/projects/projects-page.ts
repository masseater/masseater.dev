import type { HtmlElement } from "@masseater.dev/effect-ui";
import { plain, verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { AppRoute, sectionMeta } from "#/config/index.ts";
import { entryPath } from "#/entry/index.ts";
import { TagFilter, tagCounts, withTag } from "#/filter-by-tag/index.ts";
import { messages } from "#/messages.ts";
import { listedProjects } from "#/projects/listed-projects.ts";
import type { ListedProject } from "#/projects/listed-projects.ts";
import { TagList } from "#/ui/index.ts";

/** @hime5 portfolio.projects-page.link-class */
const LINK_CLASS = "hover:text-foreground transition-colors";

const hrefOf = (tag: Option.Option<string>): string =>
  AppRoute.print(AppRoute.Projects({ search: { tag: Option.getOrUndefined(tag) } }));

const ProjectMeta = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ListedProject }>): HtmlElement<Msg, "div"> => {
  const blogs = pipe(
    project.blogs,
    Arr.map((blog) =>
      html.a
        .key(blog.slug)
        .class(LINK_CLASS)
        .attr("href", entryPath(blog))
        .children(messages.text("blogLink")),
    ),
  );
  const links = pipe(
    project.links,
    Arr.map((link) =>
      html.a
        .key(link.href)
        .class(LINK_CLASS)
        .attr("href", link.href)
        .children(verbatim(link.label)),
    ),
  );
  return html.div
    .class(
      "font-display text-foreground/50 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tracking-widest uppercase",
    )
    .children(TagList({ html, tags: project.tags }), ...blogs, ...links);
};

const ProjectItem = <Msg>({
  html,
  project,
}: Readonly<{ html: Html.H<Msg>; project: ListedProject }>): HtmlElement<Msg, "li"> => {
  const name = html.a
    .class(
      "font-display hover:text-foreground/70 shrink-0 self-start text-xl font-light transition-colors sm:w-64",
    )
    .attr("href", project.href)
    .children(verbatim(project.name));
  const body = html.div
    .class("flex min-w-0 flex-col gap-2")
    .children(
      html.p.class("text-foreground/70 text-sm").children(verbatim(project.description)),
      ProjectMeta({ html, project }),
    );
  return html.li
    .key(project.href)
    .class(
      "border-foreground/10 flex flex-col gap-2 border-t py-5 sm:flex-row sm:items-baseline sm:gap-8",
    )
    .children(name, body);
};

const projectsView = <Msg>({
  html,
  tag,
}: Readonly<{ html: Html.H<Msg>; tag: Option.Option<string> }>): HtmlElement<Msg, "div"> => {
  const items = pipe(
    withTag(tag)(listedProjects),
    Arr.map((project) => ProjectItem({ html, project })),
  );
  return html.div
    .class("xl:collection-columns flex flex-col gap-8 xl:grid xl:items-start")
    .attr("data-wide", "")
    .children(
      html.h1.class("sr-only").children(verbatim(sectionMeta.projects.title)),
      TagFilter({ html, activeTag: tag, counts: tagCounts(listedProjects), hrefOf }),
      html.ul
        .attr("role", "list")
        .class("border-foreground/10 min-w-0 border-b xl:col-start-2 xl:row-start-1")
        .children(items),
    );
};

/** @stability experimental */
export const ProjectsPage = plain(
  "ProjectsPage",
  Schema.Struct({ tag: Schema.optional(Schema.String) }),
  (html, { tag }) => projectsView({ html, tag: Option.fromUndefinedOr(tag) }),
);
