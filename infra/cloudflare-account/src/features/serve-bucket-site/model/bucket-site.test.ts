import { expect, test } from "vite-plus/test";

import { bucketPageHeaders, bucketSiteRules, onBucket } from "./bucket-site.ts";

const SITE = {
  host: "shelf.example.com",
  workerPaths: ["/api/*", "/mcp*", "/favicon.ico"],
  sources: { frame: ["https://player.example.com"] },
} as const;

test("matches the paths R2 serves on the site's host and leaves the Worker's paths alone", () => {
  expect(onBucket(SITE)).toBe(
    'http.host eq "shelf.example.com" and not (starts_with(http.request.uri.path, "/api/") or starts_with(http.request.uri.path, "/mcp") or http.request.uri.path eq "/favicon.ico")',
  );
});

test("points the bucket's pages at the speculation rules file their plover app serves", () => {
  const headers = bucketPageHeaders(SITE);

  expect(headers["Speculation-Rules"]).toBe(`"/_speculation-rules"`);
  expect(headers["Content-Security-Policy"]).not.toContain("speculation");
});

test("adds the headers, caches and rewrites the home page only where R2 serves", () => {
  const rules = bucketSiteRules(SITE);

  expect(rules.responseHeaders.expression).toBe(onBucket(SITE));
  expect(rules.cacheSettings.expression).toBe(onBucket(SITE));
  expect(rules.requestTransform.expression).toBe(
    'http.host eq "shelf.example.com" and http.request.uri.path eq "/"',
  );
});
