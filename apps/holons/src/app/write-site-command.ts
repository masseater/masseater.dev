import { runMain } from "@r_masseater/node-repo/node-main";
import { Effect, FileSystem, Path } from "effect";

import { pageHeaders } from "#/features/write-site/index.ts";
import { ASSETS_DIR, OUTDIR, SITE_DIR } from "#/shared/config/index.ts";

/** @hime5 holons.write-site-command.page */
const PAGE = "index.html";

/** @hime5 holons.write-site-command.headers-file */
const HEADERS_FILE = "_headers";

/** @hime5 holons.write-site-command.program */
const program = Effect.gen(function* writeSite() {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const html = yield* fileSystem.readFileString(path.join(ASSETS_DIR, PAGE));
  yield* fileSystem.remove(OUTDIR, { recursive: true, force: true });
  yield* fileSystem.makeDirectory(path.join(OUTDIR, SITE_DIR), { recursive: true });
  yield* fileSystem.copyFile(path.join(ASSETS_DIR, PAGE), path.join(OUTDIR, SITE_DIR, PAGE));
  const headers = yield* pageHeaders(html);
  yield* fileSystem.writeFileString(path.join(OUTDIR, HEADERS_FILE), headers);
});

export const runWriteSite = (): void => {
  program.pipe(Effect.scoped, runMain("holons-write-site"));
};
