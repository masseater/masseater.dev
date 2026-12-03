import { fileURLToPath } from "node:url";

import {
  DEFAULT_COMPATIBILITY_DATE,
  withDefaultFlags,
} from "@alchemy.run/cloudflare-runtime/core/internal/constants";
import cloudflare from "@alchemy.run/cloudflare-runtime/rolldown";
import { Array as Arr, Effect, pipe } from "effect";
import { Miniflare } from "miniflare";
import { rolldown } from "rolldown";
import type { OutputChunk } from "rolldown";
import { expect, test } from "vite-plus/test";

const MAIN = fileURLToPath(new URL("./site.ts", import.meta.url));
const FLAGS = withDefaultFlags([]);
const WORKER_CONDITIONS = ["workerd", "worker", "browser", "import", "default"];
const OK = 200;
const SECURITY_TXT = "https://masseater.dev/.well-known/security.txt";
const BUNDLING = { timeout: 60_000 };

const bundled = Effect.acquireUseRelease(
  Effect.promise(() =>
    rolldown({
      input: MAIN,
      platform: "neutral",
      resolve: { conditionNames: WORKER_CONDITIONS },
      plugins: cloudflare({
        compatibilityDate: DEFAULT_COMPATIBILITY_DATE,
        compatibilityFlags: FLAGS,
      }),
      logLevel: "silent",
    }),
  ),
  (bundle) => Effect.promise(() => bundle.generate({ format: "es" })),
  (bundle) => Effect.promise(() => bundle.close()),
).pipe(
  Effect.map(({ output }) =>
    pipe(
      output,
      Arr.filter((file): file is OutputChunk => file.type === "chunk"),
      Arr.map((chunk) => ({
        type: "ESModule" as const,
        path: chunk.fileName,
        contents: chunk.code,
      })),
    ),
  ),
);

const started = Effect.acquireRelease(
  bundled.pipe(
    Effect.map(
      (modules) =>
        new Miniflare({
          modules,
          compatibilityDate: DEFAULT_COMPATIBILITY_DATE,
          compatibilityFlags: FLAGS,
        }),
    ),
  ),
  (miniflare) => Effect.promise(() => miniflare.dispose()),
);

const fetched = (miniflare: Miniflare): Effect.Effect<number> =>
  Effect.promise(() => miniflare.dispatchFetch(SECURITY_TXT)).pipe(
    Effect.map((response) => response.status),
  );

test("alchemy が Vite を通さずに束ねた Worker が起動して応答する", BUNDLING, () =>
  Effect.runPromise(
    Effect.gen(function* startWorker() {
      const miniflare = yield* started;
      const status = yield* fetched(miniflare);

      expect(status).toBe(OK);
    }).pipe(Effect.scoped),
  ),
);
