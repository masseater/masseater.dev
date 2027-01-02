import { Boolean as Bool, Effect, FileSystem, Option, Path, Record as Rec } from "effect";
import type { BrowserContext, Route } from "playwright";

import { inBrowser } from "#/browser.ts";

/** @hime5 monkey-test.serve-directory.served-origin */
export const SERVED_ORIGIN = "https://served.monkey.test";

/** @hime5 monkey-test.serve-directory.not-found */
const NOT_FOUND = 404;

/** @hime5 monkey-test.serve-directory.ok */
const OK = 200;

/** @hime5 monkey-test.serve-directory.index */
const INDEX = "index.html";

/** @hime5 monkey-test.serve-directory.plain */
const PLAIN = "text/plain";

/** @hime5 monkey-test.serve-directory.types */
const TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

const fileOf = Effect.fn(function* fileOf(input: Readonly<{ root: string; pathname: string }>) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const target = path.join(input.root, decodeURIComponent(input.pathname));
  const info = yield* fs.stat(target).pipe(
    Effect.asSome,
    Effect.catchReason("PlatformError", "NotFound", () => Effect.succeedNone),
  );
  const isDirectory = Option.exists(info, ({ type }) => type === "Directory");
  return Bool.match(isDirectory, {
    onTrue: () => path.join(target, INDEX),
    onFalse: () => target,
  });
});

const answer = Effect.fn(function* answer(input: Readonly<{ root: string; route: Route }>) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const { pathname } = new URL(input.route.request().url());
  const file = yield* fileOf({ root: input.root, pathname });
  const body = yield* fs.readFile(file).pipe(
    Effect.asSome,
    Effect.catchReason("PlatformError", "NotFound", () => Effect.succeedNone),
  );
  yield* Option.match(body, {
    onNone: () => inBrowser(() => input.route.fulfill({ status: NOT_FOUND, body: "" })),
    onSome: (bytes) =>
      inBrowser(() =>
        input.route.fulfill({
          status: OK,
          body: Buffer.from(bytes),
          contentType: Rec.get(TYPES, path.extname(file)).pipe(Option.getOrElse(() => PLAIN)),
        }),
      ),
  });
});

/** @internal */
export const serveDirectory = Effect.fn(function* serveDirectory(
  input: Readonly<{ context: BrowserContext; root: string }>,
) {
  const services = yield* Effect.context<FileSystem.FileSystem | Path.Path>();
  const run = Effect.runPromiseWith(services);
  yield* inBrowser(() =>
    input.context.route(`${SERVED_ORIGIN}/**`, (route) =>
      run(answer({ root: input.root, route }).pipe(Effect.ignore({ log: "Warn" }))),
    ),
  );
});
