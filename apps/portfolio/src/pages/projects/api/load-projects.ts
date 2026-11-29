import { Array as Arr, Effect, Option, pipe } from "effect";
import type { Schema } from "effect";

import { entryOf } from "#/entities/entry/index.ts";
import type { Entry, EntryResult } from "#/entities/entry/index.ts";
import { projects } from "#/entities/project/index.ts";
import type { Project } from "#/entities/project/index.ts";

export type ListedProject = Readonly<Omit<Project, "blogs"> & { blogs: readonly Entry[] }>;

const published = (result: EntryResult): Option.Option<Entry> => {
  if (result.status === "found" && result.entry.status === "published") {
    return Option.some(result.entry);
  }
  return Option.none();
};

const listed = (project: Project): Effect.Effect<ListedProject, Schema.SchemaError> =>
  Effect.forEach(project.blogs, entryOf, { concurrency: 1 }).pipe(
    Effect.map((results) => ({
      ...project,
      blogs: pipe(results, Arr.map(published), Arr.getSomes),
    })),
  );

export const loadProjects = (): Promise<readonly ListedProject[]> =>
  Effect.runPromise(Effect.forEach(projects, listed, { concurrency: 1 }));
