import { makeD1 } from "@masseater.dev/d1-test";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Effect, Layer, Option } from "effect";

import { UploadMetrics } from "#/features/store-conversations/index.server.ts";
import type { MetricsSink } from "#/features/store-conversations/index.server.ts";
import { services } from "#/shared/api/index.server.ts";
import type { Gate, Principal } from "#/shared/auth/index.server.ts";
import { ConversationObjects } from "#/shared/conversation/index.server.ts";
import type { ObjectStore } from "#/shared/conversation/index.server.ts";
import { Database, databaseOf } from "#/shared/db/index.server.ts";
import { Embedder } from "#/shared/trait/index.server.ts";

import type { WatashiServices } from "./layer.server.ts";

/** @hime5 watashi-mcp.upload.test.support.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../../../drizzle/", import.meta.url).href,
  tables: ["conversation_chunk", "conversation_session"],
});

export const { resetDatabase } = testD1;

/** @hime5 watashi-mcp.upload.test.support.objects */
export const objects = new Map<string, Uint8Array>();

/** @hime5 watashi-mcp.upload.test.support.refused-puts */
export const refusedPuts = new Set<string>();

/** @hime5 watashi-mcp.upload.test.support.store */
const store: ObjectStore = {
  get: () => Promise.reject(new Error("the upload API does not read objects")),
  put: (key, body) => {
    if (refusedPuts.has(key)) {
      return Promise.reject(new Error("R2 is down"));
    }
    objects.set(key, body);
    return Promise.resolve();
  },
  delete: (key) => {
    objects.delete(key);
    return Promise.resolve();
  },
};

/** @hime5 watashi-mcp.upload.test.support.points */
export const points: unknown[] = [];

/** @hime5 watashi-mcp.upload.test.support.metrics */
const metrics: MetricsSink = {
  writeDataPoint: (point) => {
    points.push(point);
  },
};

const unusedEmbedder = (): Promise<never> =>
  Promise.reject(new Error("the upload API does not embed"));

/** @hime5 watashi-mcp.upload.test.support.drizzled */
const drizzled = testD1.database.pipe(Effect.map(databaseOf));

/** @hime5 watashi-mcp.upload.test.support.test-layer */
const testLayer: Layer.Layer<WatashiServices> = Layer.mergeAll(
  services,
  Layer.effect(Database, drizzled),
  Layer.succeed(ConversationObjects, store),
  Layer.succeed(UploadMetrics, metrics),
  Layer.succeed(Embedder, unusedEmbedder),
);

/** @hime5 watashi-mcp.upload.test.support.service */
const SERVICE: Principal = { via: "service" };

/** @hime5 watashi-mcp.upload.test.support.signed-in */
export const SIGNED_IN = "x-test-principal";

const signedIn = (request: Request): Option.Option<Principal> =>
  Option.fromNullishOr(request.headers.get(SIGNED_IN)).pipe(Option.as(SERVICE));

const verify = (request: Request): Effect.Effect<Option.Option<Principal>> =>
  Effect.succeed(signedIn(request));

const run = runner(testLayer);

/** @hime5 watashi-mcp.upload.test.support.gate @internal */
export const gate: Gate<WatashiServices> = { verify, run };

/** @internal */
export const provided = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, WatashiServices>,
): Effect.Effect<Success> => Effect.promise(() => run(effect));

export const sql = (statement: string): Effect.Effect<unknown> =>
  testD1.database.pipe(
    Effect.flatMap((database) => Effect.promise(() => database.prepare(statement).run())),
  );
