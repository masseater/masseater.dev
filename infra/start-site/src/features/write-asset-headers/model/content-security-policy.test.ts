import { Array as Arr, Option, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { contentSecurityPolicy } from "./content-security-policy.ts";

const directive = (policy: string, name: string): readonly string[] =>
  pipe(
    Str.split(policy, "; "),
    Arr.findFirst(Str.startsWith(`${name} `)),
    Option.map(Str.split(" ")),
    Option.getOrElse((): readonly string[] => []),
  );

test("a site allows nothing from a CDN", () => {
  expect(contentSecurityPolicy({ scriptHashes: [], blobWorkers: false })).not.toContain(
    "cdn.jsdelivr.net",
  );
});

test("blobWorkers allows blob workers", () => {
  const blobOnly = contentSecurityPolicy({ scriptHashes: [], blobWorkers: true });

  expect(directive(blobOnly, "worker-src")).toStrictEqual(["worker-src", "'self'", "blob:"]);
});
