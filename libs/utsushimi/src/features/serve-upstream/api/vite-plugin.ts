import { Effect, FileSystem, Option, Path, Record as Rec, String as Str, pipe } from "effect";
import type { Connect, Plugin } from "vite";

import { ensureUpstream, runtime } from "#/shared/api/index.ts";

const MOUNT = "/upstream/";
const INDEX = "index.html";
const INIT_TAG =
  '<script type="module" src="/src/features/serve-upstream/lib/harness-init.test.support.ts"></script>';
const FOUND = 200;
const NOT_FOUND = 404;
const BASE = "http://localhost";
const ROOT = "/";
const FALLBACK_TYPE = "application/octet-stream";

const MEDIA_TYPES: Readonly<Record<string, string>> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

interface Reply {
  readonly status: number;
  readonly type: string;
  readonly body: Uint8Array | string;
}

const MISSING: Reply = { status: NOT_FOUND, type: "text/plain", body: "" };

const pathOf = (url: string): string => {
  const { pathname } = new URL(url, BASE);
  if (pathname === ROOT) {
    return INDEX;
  }
  return decodeURIComponent(pathname);
};

const withInit = (html: string): string => Str.replace("<head>", `<head>${INIT_TAG}`)(html);

const readReply = Effect.fn("readReply")(function* readReply(file: string, inject: boolean) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const mediaType = pipe(
    Rec.get(MEDIA_TYPES, path.extname(file)),
    Option.getOrElse(() => FALLBACK_TYPE),
  );
  if (inject && path.basename(file) === INDEX) {
    const html = yield* fs.readFileString(file);
    return { status: FOUND, type: mediaType, body: withInit(html) };
  }
  const bytes = yield* fs.readFile(file);
  return { status: FOUND, type: mediaType, body: bytes };
});

const answer = Effect.fn("answer")(function* answer(
  directory: string,
  request: { readonly url: string; readonly inject: boolean },
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const file = path.join(directory, path.normalize(pathOf(request.url)));
  const inside = Str.startsWith(`${directory}${path.sep}`)(file);
  const exists = yield* fs.exists(file);
  if (inside && exists) {
    return yield* readReply(file, request.inject);
  }
  return MISSING;
});

export const route =
  ({
    directory,
    inject,
  }: {
    readonly directory: string;
    readonly inject: boolean;
  }): Connect.SimpleHandleFunction =>
  (request, response) => {
    pipe(
      answer(directory, { url: request.url ?? ROOT, inject }),
      Effect.orElseSucceed(() => MISSING),
      Effect.flatMap((reply) =>
        Effect.sync(() => {
          response.writeHead(reply.status, { "content-type": reply.type });
          response.end(reply.body);
        }),
      ),
      runtime.runFork,
    );
  };

export const serveUpstream = (directory: string): Plugin => ({
  name: "utsushimi-serve-upstream",
  configureServer: (server) =>
    pipe(
      Effect.promise(() => ensureUpstream(directory)),
      Effect.andThen(
        Effect.sync(() => {
          server.middlewares.use(MOUNT, route({ directory, inject: true }));
        }),
      ),
      runtime.runPromise,
    ),
});
