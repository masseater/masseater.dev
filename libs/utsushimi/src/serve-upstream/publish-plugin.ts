import { fileURLToPath } from "node:url";

import { Array as Arr, Effect, FileSystem, Path, pipe } from "effect";
import type { Plugin } from "vite";

import { ensureUpstream, runtime } from "#/api/index.ts";

import { route } from "./vite-plugin.ts";

/** @hime5 utsushimi.publish-plugin.wasm */
const WASM = "mediapipe-wasm";

/** @hime5 utsushimi.publish-plugin.published */
const PUBLISHED = [
  "models",
  "face_landmarker.task",
  "LICENSE",
  "LICENSES",
  "THIRD_PARTY_NOTICES.md",
] as const;

/** @hime5 utsushimi.publish-plugin.wasm-loader */
const WASM_LOADER = "vision_wasm_internal.js";

/** @hime5 utsushimi.publish-plugin.wasm-files */
const WASM_FILES = [WASM_LOADER, "vision_wasm_internal.wasm"] as const;

/** @hime5 utsushimi.publish-plugin.sequential */
const SEQUENTIAL = { concurrency: 1 } as const;

/** @hime5 utsushimi.publish-plugin.root */
interface Root {
  readonly directory: string;
  readonly entry: string;
  readonly prefix: string;
}

/** @hime5 utsushimi.serve-upstream.publish-plugin.published */
interface Published {
  readonly fileName: string;
  readonly source: Uint8Array;
}

/** @hime5 utsushimi.publish-plugin.publish-options */
interface PublishOptions {
  readonly cache: string;
  readonly base: string;
}

/** @hime5 utsushimi.publish-plugin.upstream-cache */
export const UPSTREAM_CACHE = fileURLToPath(
  new URL("../../node_modules/.cache/upstream", import.meta.url),
);

const wasmDirectory = (): string =>
  fileURLToPath(new URL(".", import.meta.resolve(`@mediapipe/tasks-vision/${WASM_LOADER}`)));

const filesUnder = Effect.fn("filesUnder")(function* filesUnder(root: Root) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const top = path.join(root.directory, root.entry);
  const info = yield* fs.stat(top);
  if (info.type !== "Directory") {
    return [root.entry];
  }
  const names = yield* fs.readDirectory(top, { recursive: true });
  const files = yield* pipe(
    names,
    Effect.filter((name) =>
      pipe(
        fs.stat(path.join(top, name)),
        Effect.map((found) => found.type === "File"),
      ),
    ),
  );
  return pipe(
    files,
    Arr.map((name) => path.join(root.entry, name)),
  );
});

const readAll = Effect.fn("readAll")(function* readAll(root: Root, base: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const files = yield* filesUnder(root);
  return yield* Effect.forEach(
    files,
    (file) =>
      Effect.map(fs.readFile(path.join(root.directory, file)), (source): Published => ({
        fileName: path.join(base, root.prefix, file),
        source,
      })),
    SEQUENTIAL,
  );
});

const published = Effect.fn("published")(function* published(options: PublishOptions) {
  yield* Effect.promise(() => ensureUpstream(options.cache));
  const roots: readonly Root[] = [
    ...pipe(
      PUBLISHED,
      Arr.map((entry) => ({ directory: options.cache, entry, prefix: "" })),
    ),
    ...pipe(
      WASM_FILES,
      Arr.map((entry) => ({ directory: wasmDirectory(), entry, prefix: WASM })),
    ),
  ];
  const lists = yield* Effect.forEach(roots, (root) => readAll(root, options.base), SEQUENTIAL);
  return Arr.flatten(lists);
});

export const publishUpstream = (base: string): Plugin => {
  const options: PublishOptions = { cache: UPSTREAM_CACHE, base };
  return {
    name: "utsushimi-publish-upstream",
    configureServer: (server) =>
      pipe(
        Effect.promise(() => ensureUpstream(options.cache)),
        Effect.andThen(
          Effect.sync(() => {
            server.middlewares.use(
              `/${options.base}${WASM}/`,
              route({ directory: wasmDirectory(), inject: false }),
            );
            server.middlewares.use(
              `/${options.base}`,
              route({ directory: options.cache, inject: false }),
            );
          }),
        ),
        runtime.runPromise,
      ),
    generateBundle: {
      order: "post",
      handler(): Promise<void> {
        return runtime.runPromise(
          Effect.map(published(options), (files) => {
            for (const file of files) {
              this.emitFile({ type: "asset", fileName: file.fileName, source: file.source });
            }
          }),
        );
      },
    },
  };
};
