import { Effect, Schema, String as Str } from "effect";

import { SITE_ORIGIN } from "#/shared/config/index.ts";

import type { Published } from "./bucket.server.ts";

const PRERENDER_HEADER = "x-plover-prerender";

const HTML_TYPE = "text/html; charset=utf-8";

const HOME_PATH = "/";

const HOME_OBJECT = "index.html";

export type PageServer = Readonly<{ fetch: (request: Request) => Promise<Response> }>;

const taggedError = Schema.TaggedError;

export class RenderFailed extends taggedError<RenderFailed, { readonly brand: unique symbol }>()(
  "RenderFailed",
  { path: Schema.String, status: Schema.Int },
) {}

export const objectOf = (path: string): string => {
  if (path === HOME_PATH) {
    return HOME_OBJECT;
  }
  return Str.slice(HOME_PATH.length)(path);
};

export const requestOf = (path: string): Request =>
  new Request(new URL(path, SITE_ORIGIN), { headers: { [PRERENDER_HEADER]: "1" } });

export const renderPage = Effect.fn("publish.render.page")(function* renderPage(
  web: PageServer,
  path: string,
) {
  const response = yield* Effect.promise(() => web.fetch(requestOf(path)));
  if (!response.ok) {
    return yield* RenderFailed.make({ path, status: response.status });
  }
  const body = yield* Effect.promise(() => response.text());
  return { path: objectOf(path), body, contentType: HTML_TYPE } satisfies Published;
});
