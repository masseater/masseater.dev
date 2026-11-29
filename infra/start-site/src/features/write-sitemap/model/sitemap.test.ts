import { expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { sitemapPaths, sitemapXml } from "./sitemap.ts";

it("lists every prerendered page except the 404 page, without .html", () => {
  expect(
    sitemapPaths(["app/tasks/rules.html", "app/index.html", "app/404.html", "app/assets/index.js"]),
  ).toStrictEqual(["/app/", "/app/tasks/rules"]);
});

it.effect("writes each path as a URL on the origin", () =>
  Effect.gen(function* writes() {
    const xml = yield* sitemapXml({
      origin: "https://example.com",
      paths: ["/app/", "/app/tasks/rules"],
    });
    expect(xml).toContain("<loc>https://example.com/app/</loc>");
    expect(xml).toContain("<loc>https://example.com/app/tasks/rules</loc>");
  }),
);
