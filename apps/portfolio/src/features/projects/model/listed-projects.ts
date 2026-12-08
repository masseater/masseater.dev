import { Array as Arr, Option, pipe } from "effect";

import { entryOf } from "#/shared/entry/index.ts";
import type { Entry } from "#/shared/entry/index.ts";
import { projects } from "#/shared/project/index.ts";
import type { Project } from "#/shared/project/index.ts";

/** @stability experimental */
export type ListedProject = Readonly<Omit<Project, "blogs"> & { blogs: readonly Entry[] }>;

const published = (location: Project["blogs"][number]): Option.Option<Entry> =>
  pipe(
    entryOf(location),
    Option.filter(({ status }) => status === "published"),
  );

const listed = ({ blogs, ...project }: Project): ListedProject => ({
  ...project,
  blogs: pipe(
    blogs,
    Arr.map((location) => published(location)),
    Arr.getSomes,
  ),
});

/** @hime5 portfolio.listed-projects.listed-projects @stability experimental */
export const listedProjects: readonly ListedProject[] = pipe(
  projects,
  Arr.map((project) => listed(project)),
);
