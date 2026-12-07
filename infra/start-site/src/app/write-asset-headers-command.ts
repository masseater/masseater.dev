import { runMain } from "@r_masseater/masseater-utils/node-main";
import { pageSlug, pageHashes } from "@r_masseater/masseater-utils/security-headers/static";
import type { PageHeaders } from "@r_masseater/masseater-utils/security-headers/static";
import { Array as Arr, Effect, FileSystem, Path, pipe } from "effect";
import { Command, Flag } from "effect/cli";

import { assetHeaders, contentSecurityPolicy } from "#/features/write-asset-headers/index.ts";
import pkg from "#package.json" with { type: "json" };

const OUTDIR = "dist/client";

const HEADERS_FILE = "_headers";

const pagePath = (page: string): string => `/${pageSlug(page)}`;

const policyWith =
  (blobWorkers: boolean) =>
  (scriptHashes: readonly string[]): string =>
    contentSecurityPolicy({ scriptHashes, blobWorkers });

const write = Effect.fn("build.asset-headers")(function* write({
  blobWorkers,
}: Readonly<{
  blobWorkers: boolean;
}>) {
  const policy = policyWith(blobWorkers);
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
  yield* fileSystem.writeFileString(
    path.join(OUTDIR, HEADERS_FILE),
    assetHeaders({
      documentHeaders: { "Content-Security-Policy": policy([]) },
      pages,
    }),
  );
});

const command = Command.make(
  "write-asset-headers",
  {
    blobWorkers: Flag.Boolean("blob-workers").pipe(Flag.withDefault(false)),
  },
  write,
);

const program = Command.run(command, { version: pkg.version });

export const runWriteAssetHeaders = (): void => {
  program.pipe(Effect.scoped, runMain("start-site-asset-headers"));
};
