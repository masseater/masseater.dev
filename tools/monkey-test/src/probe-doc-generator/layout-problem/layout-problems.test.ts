import { Array as Arr, Option, pipe } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { detailOf, groupProblems } from "./layout-problems.ts";
import type { LayoutProblem } from "./layout-problems.ts";

/** @hime5 monkey-test.layout-problems.test.phone */
const PHONE = 375;

/** @hime5 monkey-test.layout-problems.test.tablet */
const TABLET = 768;

/** @hime5 monkey-test.layout-problems.test.one-group */
const ONE_GROUP = 1;

/** @hime5 monkey-test.layout-problems.test.two-groups */
const TWO_GROUPS = 2;

/** @hime5 monkey-test.layout-problems.test.two-pages */
const TWO_PAGES = 2;

/** @hime5 monkey-test.layout-problems.test.wide-text */
const WIDE_TEXT = "the page scrolls sideways (900px in 375px) because of table";

/** @hime5 monkey-test.layout-problems.test.other-text */
const OTHER_TEXT = "the page scrolls sideways (700px in 768px) because of table";

const problem = (over: Partial<LayoutProblem>): LayoutProblem => ({
  width: PHONE,
  scheme: "light",
  state: "at rest",
  path: "/a/",
  text: WIDE_TEXT,
  ...over,
});

describe("groupProblems", () => {
  it("merges one problem across pages, widths and color schemes", () => {
    const groups = groupProblems([
      problem({ path: "/a/" }),
      problem({ path: "/b/", text: OTHER_TEXT, width: TABLET }),
      problem({ path: "/b/", scheme: "dark" }),
    ]);

    expect(groups).toHaveLength(ONE_GROUP);
    expect(
      pipe(
        Arr.head(groups),
        Option.map(({ pages }) => pages),
      ),
    ).toStrictEqual(Option.some(TWO_PAGES));
    expect(
      pipe(
        Arr.head(groups),
        Option.map(({ widths }) => widths),
      ),
    ).toStrictEqual(Option.some([PHONE, TABLET]));
  });

  it("keeps the same problem in another state apart", () => {
    const groups = groupProblems([problem({}), problem({ state: "with the navigation open" })]);

    expect(groups).toHaveLength(TWO_GROUPS);
  });
});

describe("detailOf", () => {
  it("names the state, text, widths, schemes and the first page", () => {
    const groups = groupProblems([
      problem({}),
      problem({ path: "/b/", width: TABLET, scheme: "dark" }),
    ]);

    expect(pipe(groups, Arr.map(detailOf))).toStrictEqual([
      `at rest: ${WIDE_TEXT} at 375/768px dark/light, first on /a/ (+1 pages)`,
    ]);
  });
});
