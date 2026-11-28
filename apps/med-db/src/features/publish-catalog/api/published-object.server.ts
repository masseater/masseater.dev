import { Boolean as Bool, Effect, Schema, String as Str } from "effect";

import type { PageMeta } from "#/entities/catalog/index.ts";
import { pageHtml } from "#/features/publish-catalog/lib/page-html.ts";
import type { PageSettings } from "#/features/publish-catalog/lib/page-html.ts";

import type { Published } from "./bucket.server.ts";

const JSON_TYPE = "application/json; charset=utf-8";

const HTML_TYPE = "text/html; charset=utf-8";

const HOME_PAGE = "index.html";

export const objectPath = (url: string): string => Str.replace(/^\//u, "")(url);

const pagePath = (meta: PageMeta): string =>
  Bool.match(meta.path === "/", {
    onTrue: () => HOME_PAGE,
    onFalse: () => objectPath(meta.path),
  });

export type JsonTarget<Data, Encoded> = Readonly<{
  schema: Schema.Codec<Data, Encoded>;
  url: string;
}>;

export const jsonObject =
  <Data, Encoded>({ schema, url }: JsonTarget<Data, Encoded>) =>
  (data: Data): Effect.Effect<Published> =>
    Schema.encodeEffect(Schema.fromJsonString(schema))(data).pipe(
      Effect.orDie,
      Effect.map((body) => ({ path: objectPath(url), body, contentType: JSON_TYPE })),
    );

export const pageObject =
  (settings: PageSettings) =>
  (meta: PageMeta): Published => ({
    path: pagePath(meta),
    body: pageHtml(settings)(meta),
    contentType: HTML_TYPE,
  });
