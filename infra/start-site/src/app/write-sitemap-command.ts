import { runMain } from "@r_masseater/masseater-utils/node-main";
import { Effect, FileSystem, Path } from "effect";
import { Command, Flag } from "effect/cli";

import { sitemapPages, sitemapUrl, sitemapXml } from "#/features/write-sitemap/index.ts";
import pkg from "#package.json" with { type: "json" };

const OUTDIR = "dist/client";

const SITEMAP_FILE = "sitemap.xml";

const write = Effect.fn("build.sitemap")(function* write({
  origin,
  basePath,
}: Readonly<{ origin: string; basePath: string }>) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const entries = yield* fileSystem.readDirectory(OUTDIR, { recursive: true });
  const urls = yield* Effect.forEach(
    sitemapPages(entries),
    (page) =>
      fileSystem
        .readFileString(path.join(OUTDIR, page.file))
        .pipe(Effect.map((html) => sitemapUrl(page, html))),
    { concurrency: "unbounded" },
  );
  const xml = yield* sitemapXml({ origin, urls });
  yield* fileSystem.writeFileString(path.join(OUTDIR, basePath, SITEMAP_FILE), xml);
});

const command = Command.make(
  "write-sitemap",
  {
    origin: Flag.String("origin"),
    basePath: Flag.String("base-path").pipe(Flag.withDefault("")),
  },
  write,
);

const program = Command.run(command, { version: pkg.version });

export const runWriteSitemap = (): void => {
  program.pipe(Effect.scoped, runMain("start-site-sitemap"));
};
