#!/usr/bin/env node
import { runMain } from "@r_masseater/node-main";
import { Array as Arr, Boolean as Bool, Effect, FileSystem, Option, Path, pipe } from "effect";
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

type Sources = Readonly<{
  clientCompute: boolean;
  blobWorkers: boolean;
  connectOrigins: readonly string[];
}>;

const policyWith =
  (sources: Sources) =>
  (scriptHashes: readonly string[]): string =>
    contentSecurityPolicy({ scriptHashes, ...sources });

const write = Effect.fn("build.asset-headers")(function* write({
  clientCompute,
  blobWorkers,
  connectOrigin,
  rootAssets,
  noindex,
}: Readonly<{
  clientCompute: boolean;
  blobWorkers: boolean;
  connectOrigin: Option.Option<string>;
  rootAssets: boolean;
  noindex: boolean;
}>) {
  const policy = policyWith({
    clientCompute,
    blobWorkers,
    connectOrigins: Option.toArray(connectOrigin),
  });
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
        "Content-Security-Policy": policy(hashes),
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
        "Content-Security-Policy": policy([]),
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
    blobWorkers: Flag.Boolean("blob-workers").pipe(Flag.withDefault(false)),
    connectOrigin: Flag.String("connect-origin").pipe(Flag.optional),
    rootAssets: Flag.Boolean("root-assets").pipe(Flag.withDefault(false)),
    noindex: Flag.Boolean("noindex").pipe(Flag.withDefault(false)),
  },
  write,
);

const program = Command.run(command, { version: pkg.version });

program.pipe(Effect.scoped, runMain("start-site-asset-headers"));
