import { Query } from "@effect/ui";
import { Effect, Schema, Stream } from "effect";

import { ProjectSchema } from "#/entities/project/model/docs.ts";
import type { Project } from "#/entities/project/model/docs.ts";
import { Store } from "#/shared/api/index.ts";

import { decoded } from "./decoded.ts";

/** @stability experimental */
export class WatchProjects extends Query.StreamService<WatchProjects>()("project/WatchProjects", {
  success: Schema.Array(ProjectSchema),
}) {
  public static readonly layer = this.toLayer(
    Effect.gen(function* build() {
      const store = yield* Store;
      return (): Stream.Stream<readonly Project[]> =>
        store.watch("projects").pipe(Stream.map(decoded(ProjectSchema)));
    }),
  );
}
