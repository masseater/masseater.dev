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

const jsdelivr = (sources: readonly string[]): readonly string[] =>
  pipe(sources, Arr.filter(Str.includes("cdn.jsdelivr.net")));

const policy = contentSecurityPolicy({
  scriptHashes: [],
  clientCompute: true,
  blobWorkers: false,
  connectOrigins: [],
});

test("scripts load only from the pinned tesseract.js worker and core paths", () => {
  expect(jsdelivr(directive(policy, "script-src"))).toStrictEqual([
    "https://cdn.jsdelivr.net/npm/tesseract.js@v7.0.0/dist/",
    "https://cdn.jsdelivr.net/npm/tesseract.js-core@v7.0.0/",
  ]);
});

test("fetches reach only the tesseract.js language data", () => {
  expect(jsdelivr(directive(policy, "connect-src"))).toStrictEqual([
    "https://cdn.jsdelivr.net/npm/@tesseract.js-data/",
  ]);
});

test("a site without client compute allows nothing from the CDN", () => {
  expect(
    contentSecurityPolicy({
      scriptHashes: [],
      clientCompute: false,
      blobWorkers: false,
      connectOrigins: [],
    }),
  ).not.toContain("cdn.jsdelivr.net");
});

test("blobWorkers allows blob workers without the client compute sources", () => {
  const blobOnly = contentSecurityPolicy({
    scriptHashes: [],
    clientCompute: false,
    blobWorkers: true,
    connectOrigins: [],
  });
  expect(directive(blobOnly, "worker-src")).toStrictEqual(["worker-src", "'self'", "blob:"]);
  expect(blobOnly).not.toContain("cdn.jsdelivr.net");
});

test("a connect origin is added to connect-src and nowhere else", () => {
  const traced = contentSecurityPolicy({
    scriptHashes: [],
    clientCompute: false,
    blobWorkers: false,
    connectOrigins: ["https://traces.example"],
  });
  expect(directive(traced, "connect-src")).toContain("https://traces.example");
  expect(directive(traced, "script-src")).not.toContain("https://traces.example");
});
