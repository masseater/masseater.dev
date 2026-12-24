import { Option } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { answerOf, carriesBearer, emptyExportFor, isMissing } from "./request-rules.ts";

/** @hime5 monkey-test.request-rules.test.origin */
const ORIGIN = "https://site.test";

describe("answerOf", () => {
  it("lets a read through and answers a write without sending it", () => {
    const read = { method: "GET", url: `${ORIGIN}/a`, origin: ORIGIN, isNavigation: false };

    expect(answerOf(read)).toBe("continue");
    expect(answerOf({ ...read, method: "POST" })).toBe("fulfill");
    expect(answerOf({ ...read, method: "delete" })).toBe("fulfill");
  });

  it("stops a navigation to another origin but not a sub-resource", () => {
    const away = { method: "GET", url: "https://other.test/", origin: ORIGIN, isNavigation: true };

    expect(answerOf(away)).toBe("abort");
    expect(answerOf({ ...away, isNavigation: false })).toBe("continue");
  });

  it("answers what a desktop screen asks of its native side, which the check does not run", () => {
    const desk = {
      method: "POST",
      url: "http://otlp.localhost/v1/traces",
      origin: "http://localhost:1420",
      isNavigation: false,
    };

    expect(answerOf(desk)).toBe("fulfill");
    expect(answerOf({ ...desk, method: "GET", url: "http://asset.localhost/a.txt" })).toBe(
      "fulfill",
    );
  });
});

describe("emptyExportFor", () => {
  it("sends a telemetry export out without what it carries", () => {
    const url = `${ORIGIN}/_otlp/v1/traces`;

    expect(answerOf({ method: "POST", url, origin: ORIGIN, isNavigation: false })).toBe("continue");
    expect(emptyExportFor(url)).toStrictEqual(Option.some('{"resourceSpans":[]}'));
    expect(emptyExportFor(`${ORIGIN}/api/traces`)).toStrictEqual(Option.none());
  });
});

describe("isMissing", () => {
  it("notices a part or a telemetry receiver that the page's own site does not serve", () => {
    const image = { status: 404, url: `${ORIGIN}/a.png`, origin: ORIGIN, resourceType: "image" };
    const receiver = { ...image, url: `${ORIGIN}/otlp/v1/traces`, resourceType: "fetch" };

    expect(isMissing(image)).toBe(true);
    expect(isMissing(receiver)).toBe(true);
    expect(isMissing({ ...receiver, status: 202 })).toBe(false);
  });

  it("leaves alone an answer the page asked for and what other sites lack", () => {
    const answer = {
      status: 404,
      url: `${ORIGIN}/api/song/1`,
      origin: ORIGIN,
      resourceType: "fetch",
    };

    expect(isMissing(answer)).toBe(false);
    expect(isMissing({ ...answer, url: "https://cdn.test/a.png", resourceType: "image" })).toBe(
      false,
    );
  });
});

describe("carriesBearer", () => {
  it("sends the token to the origin under test only", () => {
    const facts = { method: "GET", url: `${ORIGIN}/a`, origin: ORIGIN, isNavigation: false };

    expect(carriesBearer(facts)).toBe(true);
    expect(carriesBearer({ ...facts, url: "https://cdn.test/a.js" })).toBe(false);
  });
});
