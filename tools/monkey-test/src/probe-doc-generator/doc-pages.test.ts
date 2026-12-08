import { Array as Arr, String as Str, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { chooseDocPages, pagesOfSite } from "./doc-pages.ts";

/** @hime5 monkey-test.doc-pages.test.bulk-count */
const BULK_COUNT = 90;

/** @hime5 monkey-test.doc-pages.test.sample */
const SAMPLE = 6;

/** @hime5 monkey-test.doc-pages.test.seed */
const SEED = 3;

/** @hime5 monkey-test.doc-pages.test.other-seed */
const OTHER_SEED = 4;

/** @hime5 monkey-test.doc-pages.test.japanese */
const JAPANESE = encodeURI("日本");

/** @hime5 monkey-test.doc-pages.test.routes */
const routes = [
  "/",
  "/hostile/a/",
  ...Arr.makeBy(BULK_COUNT, (index) => `/bulk-skills/s${String(index)}/`),
];

const bulkOf = (chosen: readonly string[]): readonly string[] =>
  pipe(
    chosen,
    Arr.filter((route) => Str.startsWith("/bulk-skills/")(route)),
  );

describe("pagesOfSite", () => {
  it("turns every index.html into the route that serves it", () => {
    const pages = pagesOfSite([
      "index.html",
      "pkg/skill/index.html",
      "pkg/skill.md",
      "_assets/book.css",
      "日本/index.html",
    ]);

    expect(pages).toStrictEqual(["/", `/${JAPANESE}/`, "/pkg/skill/"]);
  });
});

describe("chooseDocPages", () => {
  it("keeps every page of the hostile package and samples the bulk one", () => {
    const chosen = chooseDocPages({ routes, seed: SEED });

    expect(chosen).toContain("/hostile/a/");
    expect(bulkOf(chosen)).toHaveLength(SAMPLE);
  });

  it("samples other bulk pages from another seed", () => {
    expect(bulkOf(chooseDocPages({ routes, seed: SEED }))).not.toStrictEqual(
      bulkOf(chooseDocPages({ routes, seed: OTHER_SEED })),
    );
  });
});
