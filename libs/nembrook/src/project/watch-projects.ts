import { Effect, Schema, Stream } from "effect";
import { Query } from "effect/ui";

import { Store } from "#/api/index.ts";
import { ProjectSchema } from "#/project/docs.ts";
import type { Project } from "#/project/docs.ts";

import { decoded } from "./decoded.ts";

/** @stability experimental */
export class WatchProjects extends Query.StreamService<WatchProjects>()("project/WatchProjects", {
  success: Schema.Array(ProjectSchema),
}) {}

/**
 * @hime5 nembrook.watch-projects.watch-projects-layer
 * @stability experimental
 */
export const watchProjectsLayer = WatchProjects.toLayer(
  Effect.gen(function* build() {
    const store = yield* Store;
    return (): Stream.Stream<readonly Project[]> =>
      store.watch("projects").pipe(Stream.map(decoded(ProjectSchema)));
  }),
);
