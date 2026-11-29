import { Html } from "@effect/ui/html";
import { Array as Arr, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { WatchProjects, WatchWork, totalBars } from "#/entities/project/index.ts";
import type { Project, Work } from "#/entities/project/index.ts";

import { NembrookMessage, NembrookModel } from "./messages.ts";

const EMPTY = 0;

/** @stability experimental */
export const currentProject = ({
  projects,
  id,
}: Readonly<{
  projects: AsyncResult.AsyncResult<readonly Project[]>;
  id: string;
}>): Option.Option<Project> => {
  const listed = pipe(
    AsyncResult.value(projects),
    Option.getOrElse((): readonly Project[] => []),
  );
  return pipe(
    listed,
    Arr.findFirst((project) => project.id === id),
    Option.orElse(() => Arr.head(listed)),
  );
};

/** @stability experimental */
export const NembrookDef = Html.component({
  name: "Nembrook",
  model: NembrookModel,
  message: NembrookMessage,
  queries: {
    projects: {
      query: WatchProjects,
      args: () => ({}),
      onChange: () => NembrookMessage.ChangedProjects(),
    },
    work: {
      query: WatchWork,
      args: ({ model, queries }) =>
        pipe(
          currentProject({ projects: queries.projects, id: model.project }),
          Option.map((project) => ({ project: project.id })),
          Option.getOrUndefined,
        ),
    },
  },
});

/** @stability experimental */
export interface NembrookQueries {
  readonly projects: AsyncResult.AsyncResult<readonly Project[]>;
  readonly work: AsyncResult.AsyncResult<Work>;
}

/** @stability experimental */
export const loadedProjects = (queries: NembrookQueries): Option.Option<readonly Project[]> =>
  AsyncResult.value(queries.projects);

/** @stability experimental */
export const barsOf = (queries: NembrookQueries): number =>
  pipe(
    AsyncResult.value(queries.work),
    Option.map((work) => totalBars(work.blocks)),
    Option.getOrElse(() => EMPTY),
  );
