#!/usr/bin/env node
import { runMain } from "@effect/platform-node/NodeRuntime";
import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Array as Arr, Boolean as Bool, Effect, FileSystem, Layer, Path, pipe } from "effect";
import { Command, Flag } from "effect/cli";
import { pageSlug, pageHashes } from "security-headers/static";
import type { PageHeaders } from "security-headers/static";

import {
  assetHeaders,
  contentSecurityPolicy,
  rootAssetHeaders,
} from "#/features/write-asset-headers/index.ts";
import pkg from "#package.json" with { type: "json" };

const OUTDIR = "dist/client";
const HEADERS_FILE = "_headers";

const NOINDEX_HEADER = { "X-Robots-Tag": "noindex" } as const;

const pagePath = (page: string): string => `/${pageSlug(page)}`;

const write = Effect.fn("build.asset-headers")(function* write({
  clientCompute,
  rootAssets,
  noindex,
}: Readonly<{ clientCompute: boolean; rootAssets: boolean; noindex: boolean }>) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fileSystem.readDirectory(OUTDIR, { recursive: true });
  const hashed = yield* pageHashes({
    entries,
    read: (page) => fileSystem.readFileString(path.join(OUTDIR, page)),
  });
  const pages: readonly PageHeaders[] = pipe(
    hashed,
    Arr.filter(({ hashes }) => Arr.isReadonlyArrayNonEmpty(hashes)),
    Arr.map(({ page, hashes }) => ({
      path: pagePath(page),
      headers: {
        "Content-Security-Policy": contentSecurityPolicy({ scriptHashes: hashes, clientCompute }),
      },
    })),
  );
  const headersFile = Bool.match(rootAssets, {
    onFalse: () => assetHeaders,
    onTrue: () => rootAssetHeaders,
  });
  yield* fileSystem.writeFileString(
    path.join(OUTDIR, HEADERS_FILE),
    headersFile({
      documentHeaders: {
        "Content-Security-Policy": contentSecurityPolicy({ scriptHashes: [], clientCompute }),
        ...Bool.match(noindex, { onFalse: () => ({}), onTrue: () => NOINDEX_HEADER }),
      },
      pages,
    }),
  );
});

const command = Command.make(
  "write-asset-headers",
  {
    clientCompute: Flag.Boolean("client-compute").pipe(Flag.withDefault(false)),
    rootAssets: Flag.Boolean("root-assets").pipe(Flag.withDefault(false)),
    noindex: Flag.Boolean("noindex").pipe(Flag.withDefault(false)),
  },
  write,
);

const program = Command.run(command, { version: pkg.version });

runMain(
  nodeServices.pipe(
    Layer.build,
    Effect.flatMap((context) => Effect.provideContext(program, context)),
    Effect.scoped,
  ),
);
