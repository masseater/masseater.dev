import { Link } from "@tanstack/react-router";
import { Array as Arr, pipe } from "effect";
import type { ReactNode } from "react";

import type { ListedProject } from "#/pages/projects/api/load-projects.ts";
import { TagList } from "#/shared/ui/index.ts";

const LINK_CLASS = "hover:text-foreground transition-colors";

const BLOG_LABEL = "Blog";

export const ProjectMeta = ({ project }: Readonly<{ project: ListedProject }>): ReactNode => (
  <div className="font-display text-foreground/50 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs tracking-widest uppercase">
    <TagList tags={project.tags} />
    {pipe(
      project.blogs,
      Arr.map((blog) => (
        <Link className={LINK_CLASS} key={blog.slug} params={blog} to="/$category/$slug">
          {BLOG_LABEL}
        </Link>
      )),
    )}
    {pipe(
      project.links,
      Arr.map((link) => (
        <a className={LINK_CLASS} href={link.href} key={link.href}>
          {link.label}
        </a>
      )),
    )}
  </div>
);
