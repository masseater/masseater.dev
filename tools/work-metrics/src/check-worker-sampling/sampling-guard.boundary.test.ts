import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import { parse } from "vite-plus";
import { expect, test } from "vite-plus/test";

import type { ReadSourceFile } from "./ast-helpers.ts";
import { checkStackFileSampling } from "./sampling-guard.ts";
import type { SamplingViolation } from "./sampling-guard.ts";

/** @hime5 work-metrics.sampling-guard.test.zero */
const ZERO = 0;

/** @hime5 work-metrics.sampling-guard.test.one */
const ONE = 1;

/** @hime5 work-metrics.sampling-guard.test.traced-imports */
const TRACED_IMPORTS = `
import { Workers } from "@alchemy.run/cloudflare";
import { tracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
import { Stack } from "alchemy";
import { Effect } from "effect";
`;

const fromFiles =
  (files: Readonly<Record<string, string>>): ReadSourceFile =>
  (filePath) =>
    Effect.succeed(Option.fromNullishOr(files[filePath]));

const checkParsedFiles = (
  stackFile: string,
  files: Readonly<Record<string, string>>,
): Effect.Effect<readonly SamplingViolation[]> =>
  Effect.gen(function* run() {
    for (const [relPath, source] of Rec.toEntries(files)) {
      const parsed = yield* Effect.promise(() => parse(relPath, source));

      expect(parsed.errors).toHaveLength(ZERO);
    }
    return yield* checkStackFileSampling(stackFile, fromFiles(files));
  });

test("flags unsampled cron Worker using tracedStackProps", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/demo/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `${TRACED_IMPORTS}
          export default Stack("demo", tracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("CronJob", { main: "./src/index.ts", crons: ["*/5 * * * *"] });
          }));`,
        "apps/demo/src/index.ts": `export default { fetch() { return new Response("ok"); } };`,
      });
      const first = Arr.head(violations);

      expect(violations).toHaveLength(ONE);
      expect(
        pipe(
          first,
          Option.map((violation) => violation.workerId),
        ),
      ).toStrictEqual(Option.some("CronJob"));
      expect(
        pipe(
          first,
          Option.map((violation) => violation.reasons),
        ),
      ).toStrictEqual(Option.some(["cron"]));
    }),
  ));

test("flags unsampled queue Worker using withWorkersTracing without sample rates", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/demo/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `
          import { Workers, providers } from "@alchemy.run/cloudflare";
          import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
          import { Stack } from "alchemy";
          import { Effect } from "effect";
          const traced = withWorkersTracing({ destinations: ["sink"] })(providers());
          export default Stack("demo", { providers: traced }, Effect.gen(function* () {
            yield* Workers.Worker("QueueConsumer", { main: "./src/index.ts", queues: ["jobs"] });
          }));`,
      });
      const first = Arr.head(violations);

      expect(violations).toHaveLength(ONE);
      expect(
        pipe(
          first,
          Option.map((violation) => violation.reasons),
        ),
      ).toStrictEqual(Option.some(["queue"]));
    }),
  ));

test("flags unsampled RPC Worker whose main entry re-exports a WorkerEntrypoint subclass", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/rpc-app/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `${TRACED_IMPORTS}
          export default Stack("rpc-app", tracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("RpcWorker", { main: "./src/entry.ts" });
          }));`,
        "apps/rpc-app/src/entry.ts": `export { MyRpc } from "./rpc.ts";`,
        "apps/rpc-app/src/rpc.ts": `
          import { WorkerEntrypoint } from "cloudflare:workers";
          export class MyRpc extends WorkerEntrypoint {}`,
      });
      const first = Arr.head(violations);

      expect(violations).toHaveLength(ONE);
      expect(
        pipe(
          first,
          Option.map((violation) => violation.reasons),
        ),
      ).toStrictEqual(Option.some(["rpc-entrypoint"]));
    }),
  ));

test("flags unsampled high-frequency task-cache stack when using tracedStackProps", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/task-cache/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `${TRACED_IMPORTS}
          export default Stack("task-cache", tracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("Cache", { main: "./src/cache.ts" });
          }));`,
      });
      const first = Arr.head(violations);

      expect(violations).toHaveLength(ONE);
      expect(
        pipe(
          first,
          Option.map((violation) => violation.reasons),
        ),
      ).toStrictEqual(Option.some(["high-frequency-stack"]));
    }),
  ));

test("allows cron Worker when sampledStackProps is used", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/holon-mcp/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `
          import { Workers } from "@alchemy.run/cloudflare";
          import { sampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
          import { Stack } from "alchemy";
          import { Effect } from "effect";
          const SAMPLING = { traceSampleRate: 0.05, logSampleRate: 0.1 };
          export default Stack("holon", sampledStackProps(SAMPLING), Effect.gen(function* () {
            yield* Workers.Worker("Mcp", { main: "./src/holon.ts", crons: ["* * * * *"] });
          }));`,
      });

      expect(violations).toStrictEqual([]);
    }),
  ));

test("flags unsampled cron Worker using bootstrapTracedStackProps", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/labs/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `
          import { Workers } from "@alchemy.run/cloudflare";
          import { bootstrapTracedStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
          import { Stack } from "alchemy";
          import { Effect } from "effect";
          export default Stack("labs", bootstrapTracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("CronJob", { main: "./src/index.ts", crons: ["*/5 * * * *"] });
          }));`,
        "apps/labs/src/index.ts": `export default { fetch() { return new Response("ok"); } };`,
      });

      expect(violations).toHaveLength(ONE);
    }),
  ));

test("allows cron Worker when bootstrapSampledStackProps is used", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/portfolio/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `
          import { Workers } from "@alchemy.run/cloudflare";
          import { bootstrapSampledStackProps } from "@masseater.dev/cloudflare-account/traced-providers";
          import { Stack } from "alchemy";
          import { Effect } from "effect";
          const SAMPLING = { traceSampleRate: 0.1 };
          export default Stack("portfolio", bootstrapSampledStackProps(SAMPLING), Effect.gen(function* () {
            yield* Workers.Worker("Web", { main: "./src/web.ts", crons: ["* * * * *"] });
          }));`,
      });

      expect(violations).toStrictEqual([]);
    }),
  ));

test("allows cron Worker when withWorkersTracing sets sample rates", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "infra/repositories/alchemy.broker.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `
          import { Workers, providers } from "@alchemy.run/cloudflare";
          import { withWorkersTracing } from "@r_masseater/workers-otel/workers-tracing/alchemy";
          import { Stack } from "alchemy";
          import { Effect } from "effect";
          const tracedProviders = withWorkersTracing({
            destinations: ["sink"],
            traceSampleRate: 0.1,
            logSampleRate: 0.1,
          })(providers());
          export default Stack("broker", { providers: tracedProviders }, Effect.gen(function* () {
            yield* Workers.Worker("Broker", { main: "./src/broker.ts", crons: ["0 * * * *"] });
          }));`,
      });

      expect(violations).toStrictEqual([]);
    }),
  ));

test("allows telemetry-sink stack when Worker explicitly disables invocationLogs and traces", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/telemetry-sink/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `${TRACED_IMPORTS}
          export default Stack("telemetry-sink", tracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("Telemetry", {
              main: "./src/telemetry.ts",
              observability: {
                enabled: true,
                logs: { enabled: true, invocationLogs: false, persist: true },
                traces: { enabled: false },
              },
            });
          }));`,
      });

      expect(violations).toStrictEqual([]);
    }),
  ));

test("allows cron Worker when per-worker observability headSamplingRate is below 1", () =>
  Effect.runPromise(
    Effect.gen(function* check() {
      const stackFile = "apps/demo/alchemy.run.ts";
      const violations = yield* checkParsedFiles(stackFile, {
        [stackFile]: `${TRACED_IMPORTS}
          export default Stack("demo", tracedStackProps, Effect.gen(function* () {
            yield* Workers.Worker("CronJob", {
              main: "./src/index.ts",
              crons: ["*/5 * * * *"],
              observability: {
                logs: { enabled: true, headSamplingRate: 0.1 },
                traces: { enabled: true, headSamplingRate: 0.05 },
              },
            });
          }));`,
      });

      expect(violations).toStrictEqual([]);
    }),
  ));
