import { Effect, Schema } from "effect";
import { Command } from "effect/ui";

import { Write, WrittenSchema, applyWrites } from "./doc-write.ts";
import type { Written } from "./doc-write.ts";
import { Store } from "./store.ts";

/** @stability experimental */
export class WriteDocs extends Command.Service<WriteDocs>()("store/WriteDocs", {
  args: { writes: Schema.Array(Write) },
  success: WrittenSchema,
  mode: "queue",
}) {}

/**
 * @hime5 nembrook.write-docs.write-docs-layer
 * @stability experimental
 */
export const writeDocsLayer = WriteDocs.toLayer(
  Effect.gen(function* build() {
    const store = yield* Store;
    return ({ writes }): Effect.Effect<Written> => applyWrites({ store, writes });
  }),
);
