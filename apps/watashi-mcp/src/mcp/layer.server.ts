import type { D1Database } from "@cloudflare/workers-types";
import { Layer } from "effect";
import type { Digest, SecureRandom } from "effect/crypto";

import { runToolIn, services } from "#/api/index.server.ts";
import type { ToolRun } from "#/api/index.server.ts";
import { ConversationObjects } from "#/conversation/index.server.ts";
import type { ObjectStore } from "#/conversation/index.server.ts";
import { databaseOf } from "#/db/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import { UploadMetrics } from "#/store-conversations/index.server.ts";
import type { MetricsSink } from "#/store-conversations/index.server.ts";
import { Embedder, workersEmbedder } from "#/trait/index.server.ts";

/** @hime5 watashi-mcp.mcp.layer.watashi-bindings */
export type WatashiBindings = Readonly<{
  DB: D1Database;
  AI: Ai;
  CONVERSATIONS: ObjectStore;
  CONVERSATION_UPLOADS: MetricsSink;
}>;

/**
 * @hime5 watashi-mcp.mcp.layer.watashi-services
 * @internal
 */
export type WatashiServices =
  | Database
  | Embedder
  | ConversationObjects
  | UploadMetrics
  | Digest.Digest
  | SecureRandom.SecureRandom;

/** @internal */
export const watashiLayer = (bindings: WatashiBindings): Layer.Layer<WatashiServices> =>
  Layer.mergeAll(
    services,
    databaseOf(bindings.DB),
    Layer.succeed(Embedder, workersEmbedder(bindings.AI)),
    Layer.succeed(ConversationObjects, bindings.CONVERSATIONS),
    Layer.succeed(UploadMetrics, bindings.CONVERSATION_UPLOADS),
  );

/** @internal */
export const toolRunOf = (bindings: WatashiBindings): ToolRun<WatashiServices> =>
  runToolIn(watashiLayer(bindings));
