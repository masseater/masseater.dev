import { makeD1 } from "@r_masseater/kelvorin";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Array as Arr, Effect, Layer, Option, String as Str, pipe } from "effect";

import { services } from "#/api/index.server.ts";
import type { Gate, Principal } from "#/auth/index.server.ts";
import { ConversationObjects } from "#/conversation/index.server.ts";
import type { ObjectStore } from "#/conversation/index.server.ts";
import { databaseOf, withDatabase } from "#/db/index.server.ts";
import type { Database } from "#/db/index.server.ts";
import type { WatashiServices } from "#/mcp/index.server.ts";
import { UploadMetrics } from "#/store-conversations/index.server.ts";
import type { MetricsSink } from "#/store-conversations/index.server.ts";
import { Embedder } from "#/trait/index.server.ts";

type Embed = Embedder["Service"];

type StoredObject = NonNullable<Awaited<ReturnType<ObjectStore["get"]>>>;

/** @hime5 watashi-mcp.vitest-setup.test-d1 */
const testD1 = makeD1({
  migrations: new URL("../drizzle/", import.meta.url).href,
  tables: [
    "life_record",
    "memory",
    "revision",
    "owner_trait",
    "owner_trait_evidence",
    "owner_trait_ja",
    "owner_trait_vector",
    "owner_profile",
    "trait_cursor",
    "conversation_chunk",
    "conversation_session",
  ],
});

const unusedEmbedder: Embed = () => Effect.die(new Error("these tests do not embed"));

/** @hime5 watashi-mcp.vitest-setup.character-start */
const CHARACTER_START = 0;

/** @hime5 watashi-mcp.vitest-setup.dimensions */
const DIMENSIONS = 64;

const slotsOf = (text: string): readonly number[] =>
  pipe(
    Arr.fromIterable(text),
    Arr.flatMap((char) => pipe(char, Str.codePointAt(CHARACTER_START), Option.toArray)),
    Arr.map((code) => code % DIMENSIONS),
  );

const vectorOf = (text: string): number[] => {
  const slots = slotsOf(text);
  return Arr.makeBy(
    DIMENSIONS,
    (slot) =>
      pipe(
        slots,
        Arr.filter((filled) => filled === slot),
      ).length,
  );
};

const vectorEmbedder: Embed = (text) => Effect.succeed(pipe(text, Arr.map(vectorOf)));

/** @hime5 watashi-mcp.vitest-setup.transcripts */
const transcripts = new Map<string, string>();

const gzipped = (text: string): StoredObject["body"] =>
  new Blob([text]).stream().pipeThrough(new CompressionStream("gzip"));

const storedAt = (key: string): Option.Option<StoredObject> =>
  pipe(
    Option.fromUndefinedOr(transcripts.get(key)),
    Option.map((text) => ({ body: gzipped(text) })),
  );

/** @hime5 watashi-mcp.vitest-setup.uploads */
const uploads = new Map<string, Uint8Array>();

/** @hime5 watashi-mcp.vitest-setup.refused-puts */
const refusedPuts = new Set<string>();

/** @hime5 watashi-mcp.vitest-setup.objects */
const objects: ObjectStore = {
  get: (key) => Promise.resolve(Option.getOrNull(storedAt(key))),
  put: (key, body) => {
    if (refusedPuts.has(key)) {
      return Promise.reject(new Error("R2 is down"));
    }
    uploads.set(key, body);
    return Promise.resolve();
  },
  delete: (key) => {
    uploads.delete(key);
    return Promise.resolve();
  },
};

/** @hime5 watashi-mcp.vitest-setup.points */
const points: unknown[] = [];

/** @hime5 watashi-mcp.vitest-setup.metrics */
const metrics: MetricsSink = {
  writeDataPoint: (point) => {
    points.push(point);
  },
};

const providing =
  (embed: Embed) =>
  <Success, Failure, Services>(
    effect: Effect.Effect<Success, Failure, Services>,
  ): Effect.Effect<
    Success,
    Failure,
    Exclude<Exclude<Exclude<Services, Database>, Embedder>, ConversationObjects>
  > =>
    testD1.database.pipe(
      Effect.flatMap((database) =>
        effect.pipe(
          withDatabase(database),
          Effect.provideService(Embedder, embed),
          Effect.provideService(ConversationObjects, objects),
        ),
      ),
    );

const sql = (statement: string): Effect.Effect<void> =>
  testD1.database.pipe(
    Effect.flatMap((database) => Effect.promise(() => database.prepare(statement).run())),
    Effect.asVoid,
  );

/** @hime5 watashi-mcp.vitest-setup.drizzled */
const drizzled = Layer.unwrap(testD1.database.pipe(Effect.map(databaseOf)));

/** @hime5 watashi-mcp.vitest-setup.api-layer */
const apiLayer: Layer.Layer<WatashiServices> = Layer.mergeAll(
  services,
  drizzled,
  Layer.succeed(ConversationObjects, objects),
  Layer.succeed(UploadMetrics, metrics),
  Layer.succeed(Embedder, unusedEmbedder),
);

const run = runner(apiLayer);

const served = <Success, Failure>(
  effect: Effect.Effect<Success, Failure, WatashiServices>,
): Effect.Effect<Success> => Effect.promise(() => run(effect));

/** @hime5 watashi-mcp.vitest-setup.signed-in */
const SIGNED_IN = "x-test-principal";

/** @hime5 watashi-mcp.vitest-setup.service */
const SERVICE: Principal = { via: "service" };

const verify = (request: Request): Effect.Effect<Option.Option<Principal>> =>
  Effect.succeed(Option.fromNullishOr(request.headers.get(SIGNED_IN)).pipe(Option.as(SERVICE)));

/** @hime5 watashi-mcp.vitest-setup.gate */
const gate: Gate<WatashiServices> = { verify, run };

/** @hime5 watashi-mcp.vitest-setup.signed */
const SIGNED: HeadersInit = { [SIGNED_IN]: "yes" };

/** @hime5 watashi-mcp.vitest-setup.sample-book */
const SAMPLE_BOOK = {
  record: "media_item",
  source: "said",
  mediaType: "book",
  title: "三体",
} as const;

/** @hime5 watashi-mcp.vitest-setup.watashi */
const environment = {
  resetDatabase: testD1.resetDatabase,
  provided: providing(unusedEmbedder),
  providedWithVectors: providing(vectorEmbedder),
  sql,
  transcripts,
  served,
  gate,
  SIGNED,
  uploads,
  refusedPuts,
  points,
  SAMPLE_BOOK,
} as const;

declare global {
  var watashi: typeof environment;
}

globalThis.watashi = environment;
