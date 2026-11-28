import { Array as Arr, Boolean as Bool, Option, pipe, String as Str } from "effect";

import type { PageMeta } from "#/entities/catalog/index.ts";
import { PUBLIC_APP, SITE_NAME, SITE_ORIGIN, webAnalyticsBeacon } from "#/shared/config/index.ts";

export type PageSettings = Readonly<{ beaconToken: string; indexable: boolean }>;

const escaped = (value: string): string =>
  pipe(
    value,
    Str.replaceAll("&", "&amp;"),
    Str.replaceAll('"', "&quot;"),
    Str.replaceAll("<", "&lt;"),
    Str.replaceAll(">", "&gt;"),
  );

const property = (name: string, content: string): string =>
  `<meta property="${name}" content="${escaped(content)}">`;

const named = (name: string, content: string): string =>
  `<meta name="${name}" content="${escaped(content)}">`;

const beacon = (token: string): string => {
  const { src, "data-cf-beacon": config } = webAnalyticsBeacon(token);
  return `<script defer src="${escaped(src)}" data-cf-beacon="${escaped(config)}"></script>`;
};

const imageTags = (image: Option.Option<string>): readonly string[] =>
  Option.match(image, {
    onNone: () => [named("twitter:card", "summary")],
    onSome: (url) => [
      property("og:image", url),
      named("twitter:card", "summary_large_image"),
      named("twitter:image", url),
    ],
  });

export const pageHtml =
  ({ beaconToken, indexable }: PageSettings) =>
  (meta: PageMeta): string => {
    const url = new URL(meta.path, SITE_ORIGIN).href;
    const head = [
      '<meta charset="utf-8">',
      '<meta name="viewport" content="width=device-width, initial-scale=1">',
      '<meta name="color-scheme" content="dark">',
      `<title>${escaped(meta.title)}</title>`,
      named("description", meta.description),
      ...Bool.match(indexable, { onTrue: () => [], onFalse: () => [named("robots", "noindex")] }),
      `<link rel="canonical" href="${escaped(url)}">`,
      property(
        "og:type",
        Bool.match(meta.path === "/", { onTrue: () => "website", onFalse: () => "article" }),
      ),
      property("og:site_name", SITE_NAME),
      property("og:title", meta.title),
      property("og:description", meta.description),
      property("og:url", url),
      property("og:locale", "ja_JP"),
      named("twitter:title", meta.title),
      named("twitter:description", meta.description),
      ...imageTags(meta.image),
      `<link rel="icon" href="${PUBLIC_APP.base}/favicon.ico" sizes="32x32">`,
      `<link rel="icon" href="${PUBLIC_APP.base}/icon.svg" type="image/svg+xml">`,
      `<link rel="apple-touch-icon" href="${PUBLIC_APP.base}/apple-touch-icon.png">`,
      `<link rel="stylesheet" href="${PUBLIC_APP.style}">`,
      `<script type="module" src="${PUBLIC_APP.script}"></script>`,
      beacon(beaconToken),
    ];
    return pipe(
      [
        "<!doctype html>",
        '<html lang="ja">',
        `<head>${Arr.join(head, "")}</head>`,
        `<body><div id="${PUBLIC_APP.rootId}"></div></body>`,
        "</html>",
      ],
      Arr.join(""),
    );
  };
