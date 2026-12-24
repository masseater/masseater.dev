import { Array as Arr, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { lineOf } from "#/finding/index.ts";

import { findingsOfObservations } from "./observation.ts";
import type { Observation } from "./observation.ts";

const linesOf = (observations: readonly Observation[]): readonly string[] =>
  pipe(
    findingsOfObservations({ surface: "page", target: "https://example.test/", observations }),
    Arr.map((found) => lineOf(found)),
  );

describe("findingsOfObservations", () => {
  it("reports an error that appears only under the monkey", () => {
    expect(
      linesOf([{ phase: "monkey", source: "error", text: "TypeError: x is undefined" }]),
    ).toStrictEqual(["page-error https://example.test/ TypeError: x is undefined"]);
  });

  it("drops what the page already did while it loaded, however the digits differ", () => {
    expect(
      linesOf([
        { phase: "load", source: "error", text: "timeout after 30 ms" },
        { phase: "monkey", source: "error", text: "timeout after 95 ms" },
      ]),
    ).toStrictEqual([]);
  });

  it("ignores a failed resource, which the server error covers", () => {
    expect(
      linesOf([{ phase: "monkey", source: "error", text: "Failed to load resource: 500" }]),
    ).toStrictEqual([]);
  });

  it("reports a server error and counts a repeat once", () => {
    expect(
      linesOf([
        { phase: "monkey", source: "server-error", text: "500 https://example.test/api?q=1" },
        { phase: "monkey", source: "server-error", text: "500 https://example.test/api?q=2" },
      ]),
    ).toStrictEqual(["page-server-error https://example.test/ 500 https://example.test/api?q=1"]);
  });
});

describe("findingsOfObservations for what the site itself causes", () => {
  it("reports what the page's own site does not serve, even while it loads", () => {
    expect(
      linesOf([
        { phase: "load", source: "missing", text: "404 https://example.test/otlp/v1/traces" },
        { phase: "monkey", source: "missing", text: "404 https://example.test/otlp/v1/traces" },
      ]),
    ).toStrictEqual(["page-missing https://example.test/ 404 https://example.test/otlp/v1/traces"]);
  });

  it("reports what the site's own policy blocks once, without the message of the console", () => {
    expect(
      linesOf([
        { phase: "load", source: "blocked", text: "font-src data" },
        {
          phase: "monkey",
          source: "error",
          text: `Loading the font 'data:font/woff2;base64,AA' violates the following Content Security Policy directive: "default-src 'self'".`,
        },
        { phase: "monkey", source: "blocked", text: "font-src data" },
      ]),
    ).toStrictEqual(["page-blocked https://example.test/ font-src data"]);
  });
});
