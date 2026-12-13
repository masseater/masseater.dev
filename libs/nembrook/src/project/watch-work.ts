import { Effect, Schema, Stream } from "effect";
import { Query } from "effect/ui";

import { Store } from "#/api/index.ts";
import {
  BlockSchema,
  IdeaSchema,
  JoinNoteSchema,
  ReleaseSchema,
  RequestSchema,
  WorkSchema,
} from "#/project/docs.ts";
import type { Work } from "#/project/docs.ts";

import { decoded } from "./decoded.ts";

/** @stability experimental */
export class WatchWork extends Query.StreamService<WatchWork>()("project/WatchWork", {
  args: { project: Schema.String },
  success: WorkSchema,
}) {}

/**
 * @hime5 nembrook.watch-work.watch-work-layer
 * @stability experimental
 */
export const watchWorkLayer = WatchWork.toLayer(
  Effect.gen(function* build() {
    const store = yield* Store;
    return ({ project }): Stream.Stream<Work> => {
      const folder = <Item>(
        name: string,
        schema: Schema.Codec<Item, unknown>,
      ): Stream.Stream<readonly Item[]> =>
        store.watch(`projects/${project}/${name}`).pipe(Stream.map(decoded(schema)));
      return Stream.zipLatestAll(
        folder("blocks", BlockSchema),
        folder("joins", JoinNoteSchema),
        folder("ideas", IdeaSchema),
        folder("releases", ReleaseSchema),
        folder("requests", RequestSchema),
      ).pipe(
        Stream.map(([blocks, joins, ideas, releases, requests]) => ({
          blocks,
          joins,
          ideas,
          releases,
          requests,
        })),
      );
    };
  }),
);
