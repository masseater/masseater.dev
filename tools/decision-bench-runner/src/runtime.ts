import { query } from "@anthropic-ai/claude-agent-sdk";
import { sqliteStore } from "@r_masseater/node-repo/sqlite-store";
import {
  Context,
  Duration,
  Effect,
  Exit,
  FileSystem,
  Layer,
  Path,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import { Hex } from "effect/encoding";
import { PersistedCache, Persistable, Persistence } from "effect/persistence";

import { BenchStore, makeCache, toJson } from "./store.ts";
import type { Cached } from "./store.ts";

/** @hime5 decision-bench-runner.runtime.opus-model */
const OPUS_MODEL = "claude-opus-5-5";

/** @hime5 decision-bench-runner.runtime.opus-effort */
const OPUS_EFFORT = "high";

/** @hime5 decision-bench-runner.runtime.reason-start */
const REASON_START = 0;

/** @hime5 decision-bench-runner.runtime.reason-length */
const REASON_LENGTH = 500;

/** @hime5 decision-bench-runner.runtime.opus-row-schema */
const OpusRowSchema = Schema.Struct({ output: Schema.Unknown, costUsd: Schema.Finite });

type OpusRow = typeof OpusRowSchema.Type;

/** @hime5 decision-bench-runner.runtime.prompt */
interface Prompt {
  readonly system: string;
  readonly prompt: string;
  readonly jsonSchema: object;
}

interface Ask<Codec extends Schema.Top> extends Prompt {
  readonly schema: Codec;
  readonly sample: number;
}

interface Asked<Value> {
  readonly output: Value;
  readonly costUsd: number;
}

/** @internal */
export class Opus extends Context.Service<
  Opus,
  {
    readonly ask: <Codec extends Schema.Codec<unknown, unknown>>(
      request: Ask<Codec>,
    ) => Effect.Effect<Asked<Codec["Type"]>>;
  }
>()("decision-bench-runner/runtime/Opus") {}

/** @hime5 decision-bench-runner.runtime.opus-services */
type OpusServices = FileSystem.FileSystem;

const keepWhen = (keep: boolean): Duration.Duration => {
  if (keep) {
    return Duration.infinity;
  }
  return Duration.zero;
};

const sha256Hex = (text: string): Effect.Effect<string> =>
  Effect.promise(() => crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))).pipe(
    Effect.map((digest) => Hex.encode(new Uint8Array(digest))),
  );

/** @hime5 decision-bench-runner.runtime.make-store */
const makeStore = Effect.gen(function* makeStore() {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const platform = yield* Effect.context<FileSystem.FileSystem | Path.Path>();
  const root = path.resolve(import.meta.dirname, "../../..");
  const benchPath = (...segments: readonly string[]): string => path.join(root, ...segments);
  const makePersistedCache = Effect.fn("makePersistedCache")(function* makePersistedCache<
    Codec extends Schema.Codec<unknown, unknown>,
  >(storeId: string, success: Codec, keep: (value: Codec["Type"]) => boolean) {
    const store = sqliteStore({ file: benchPath("cache", "bench.db") });
    const persistence = yield* Layer.build(Persistence.layerKvs.pipe(Layer.provide(store)));
    const Call = Persistable.Class<{
      payload: { key: string; compute: Effect.Effect<Codec["Type"]> };
    }>()(storeId, { primaryKey: ({ key }) => key, success });
    const cache = yield* PersistedCache.make<InstanceType<typeof Call>>((call) => call.compute, {
      storeId: `${storeId}-`,
      timeToLive: (exit) => keepWhen(Exit.isSuccess(exit) && keep(exit.value)),
    }).pipe(Effect.provideContext(persistence));
    const cached: Cached<Codec["Type"]> = (key, compute) =>
      toJson(key).pipe(
        Effect.flatMap(sha256Hex),
        Effect.flatMap((hash) => cache.get(new Call({ key: hash, compute }))),
        Effect.orDie,
      );
    return cached;
  });
  return BenchStore.of({
    benchPath,
    exists: (file) => fileSystem.exists(file).pipe(Effect.orDie),
    readText: (file) => fileSystem.readFileString(file).pipe(Effect.orDie),
    writeText: (file, text) =>
      fileSystem
        .makeDirectory(path.dirname(file), { recursive: true })
        .pipe(Effect.andThen(fileSystem.writeFileString(file, text)), Effect.orDie),
    sha256Hex,
    cache: (storeId, success, keep) =>
      makePersistedCache(storeId, success, keep).pipe(
        Effect.provideContext(platform),
        Effect.orDie,
      ),
  });
});

/** @hime5 decision-bench-runner.runtime.result-message-schema */
const ResultMessageSchema = Schema.Struct({
  type: Schema.Literal("result"),
  subtype: Schema.String,
  is_error: Schema.Boolean,
  total_cost_usd: Schema.Finite,
  structured_output: Schema.optionalKey(Schema.Unknown),
  result: Schema.optionalKey(Schema.String),
});

type ClaudeResult = typeof ResultMessageSchema.Type;

const isResultMessage = Schema.is(ResultMessageSchema);

const runClaude = Effect.fn("runClaude")(function* runClaude(request: Prompt) {
  const fileSystem = yield* FileSystem.FileSystem;
  const cwd = yield* fileSystem.makeTempDirectoryScoped();
  const messages = query({
    prompt: request.prompt,
    options: {
      cwd,
      model: OPUS_MODEL,
      effort: OPUS_EFFORT,
      systemPrompt: request.system,
      tools: [],
      settingSources: [],
      mcpServers: {},
      strictMcpConfig: true,
      persistSession: false,
      outputFormat: { type: "json_schema", schema: { ...request.jsonSchema } },
    },
  });
  const last = yield* Stream.fromAsyncIterable(messages, (cause) =>
    pipe(String(cause), Str.slice(REASON_START, REASON_LENGTH)),
  ).pipe(Stream.filter(isResultMessage), Stream.runLast, Effect.orDie);
  return yield* Effect.fromOption(last).pipe(
    Effect.catchCause(() => Effect.die("the agent ended without a result")),
  );
}, Effect.scoped);

const structuredOutput = (result: ClaudeResult): Effect.Effect<OpusRow> => {
  if (result.is_error || !("structured_output" in result)) {
    return Effect.die(result.result ?? "no structured output");
  }
  return Effect.succeed({ output: result.structured_output, costUsd: result.total_cost_usd });
};

const keepAll = (): boolean => true;

/** @hime5 decision-bench-runner.runtime.make-opus */
const makeOpus = Effect.gen(function* makeOpus() {
  const services = yield* Effect.context<OpusServices>();
  const cached = yield* makeCache("opus", OpusRowSchema, keepAll);
  const lookup = (request: Prompt & Readonly<{ sample: number }>): Effect.Effect<OpusRow> =>
    cached(
      {
        model: OPUS_MODEL,
        effort: OPUS_EFFORT,
        system: request.system,
        prompt: request.prompt,
        jsonSchema: request.jsonSchema,
        sample: request.sample,
      },
      runClaude(request).pipe(
        Effect.flatMap(structuredOutput),
        Effect.provideContext(services),
        Effect.orDie,
      ),
    );
  return Opus.of({
    ask: (request) =>
      lookup(request).pipe(
        Effect.flatMap((row) =>
          Schema.decodeUnknownEffect(request.schema)(row.output).pipe(
            Effect.map((output) => ({ output, costUsd: row.costUsd })),
          ),
        ),
        Effect.orDie,
      ),
  });
});

/**
 * @hime5 decision-bench-runner.runtime.bench-layer
 * @internal
 */
export const benchLayer = Layer.effect(Opus, makeOpus).pipe(
  Layer.provideMerge(Layer.effect(BenchStore, makeStore)),
);
