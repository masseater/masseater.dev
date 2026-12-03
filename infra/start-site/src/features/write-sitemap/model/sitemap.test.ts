import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { sitemapPages, sitemapUrl, sitemapXml } from "./sitemap.ts";

it("lists every prerendered page except the 404 page, without .html", () => {
  expect(
    sitemapPages(["app/tasks/rules.html", "app/index.html", "app/404.html", "app/assets/index.js"]),
  ).toStrictEqual([
    { file: "app/index.html", path: "/app/" },
    { file: "app/tasks/rules.html", path: "/app/tasks/rules" },
  ]);
});

it("takes the last modified date from the article meta of the page", () => {
  expect(
    sitemapUrl(
      { file: "blogs/a.html", path: "/blogs/a" },
      '<head><meta property="article:modified_time" content="2026-11-01"></head>',
    ),
  ).toStrictEqual({ url: "/blogs/a", lastmod: "2026-11-01" });
  expect(sitemapUrl({ file: "index.html", path: "/" }, "<head></head>")).toStrictEqual({
    url: "/",
  });
});

it.effect("writes each URL on the origin with its last modified date", () =>
  Effect.gen(function* writes() {
    const xml = yield* sitemapXml({
      origin: "https://example.com",
      urls: [{ url: "/app/" }, { url: "/app/tasks/rules", lastmod: "2026-11-01" }],
    });

    expect(xml).toContain("<loc>https://example.com/app/</loc>");
    expect(xml).toContain("<loc>https://example.com/app/tasks/rules</loc>");
    expect(xml).toContain("<lastmod>2026-11-01");
  }),
);
