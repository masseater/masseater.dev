import type { D1Database } from "@cloudflare/workers-types";
import { japanGeneration, japanObject } from "@r_masseater/cloudflare-site/japan";
import { run, runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Layer, Logger } from "effect";

import { ConversationObjects } from "#/conversation/index.server.ts";
import type { ObjectStore } from "#/conversation/index.server.ts";
import { databaseOf } from "#/db/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import { Embedder, workersEmbedder } from "#/trait/index.server.ts";

type Run<Services> = ReturnType<typeof runner<Services, never>>;

/** @hime5 watashi-mcp.build-traits.trait-services.trait-bindings */
export type TraitBindings = Readonly<{ DB: D1Database; AI: Ai; CONVERSATIONS: ObjectStore }>;

/** @hime5 watashi-mcp.build-traits.trait-services.trait-services */
export type TraitServices = Database | Embedder | ConversationObjects;

/** @hime5 watashi-mcp.trait-services.server.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

const traitServices = (bindings: TraitBindings): Layer.Layer<TraitServices> => {
  const embed = workersEmbedder(bindings.AI);
  return Layer.mergeAll(
    databaseOf(bindings.DB),
    Layer.succeed(Embedder, embed),
    Layer.succeed(ConversationObjects, bindings.CONVERSATIONS),
  );
};

export const traitRunner = (bindings: TraitBindings): Run<TraitServices> =>
  runner(Layer.mergeAll(logger, traitServices(bindings)));

export const awaited = (call: () => PromiseLike<unknown>): Promise<void> =>
  run(Effect.promise(call).pipe(Effect.asVoid));

export const ownerOf = <Stub>(
  namespace: Readonly<{
    getByName: (name: string, options: ReturnType<typeof japanObject>) => Stub;
  }>,
): Stub => namespace.getByName(`owner${japanGeneration()}`, japanObject());
