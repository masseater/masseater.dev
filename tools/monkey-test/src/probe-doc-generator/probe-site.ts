import {
  Array as Arr,
  Boolean as Bool,
  Duration,
  Effect,
  Option,
  String as Str,
  pipe,
} from "effect";
import type { Browser, BrowserContextOptions, Page } from "playwright";

import { inBrowser } from "#/browser.ts";
import { layoutProblemsOf } from "#/layout-problem/index.ts";
import type { LayoutProblem } from "#/layout-problem/index.ts";
import {
  dialogScript,
  navigationScript,
  NARROW_LIMIT,
  SEARCH_QUERY_LENGTH,
} from "#/probe-doc-generator/shell-script.ts";
import { SERVED_ORIGIN, serveDirectory } from "#/serve-directory.ts";

/** @hime5 monkey-test.probe-site.small-phone */
const SMALL_PHONE = 320;

/** @hime5 monkey-test.probe-site.phone */
const PHONE = 375;

/** @hime5 monkey-test.probe-site.tablet */
const TABLET = 768;

/** @hime5 monkey-test.probe-site.laptop */
const LAPTOP = 1280;

/** @hime5 monkey-test.probe-site.desktop */
const DESKTOP = 1920;

/** @hime5 monkey-test.probe-site.none */
const NONE = 0;

/** @hime5 monkey-test.probe-site.widths */
const WIDTHS = [SMALL_PHONE, PHONE, TABLET, LAPTOP, DESKTOP];

type Scheme = Extract<BrowserContextOptions["colorScheme"], "light" | "dark">;

const SCHEMES: readonly Scheme[] = ["light", "dark"];

/** @hime5 monkey-test.probe-site.height */
const HEIGHT = 800;

/** @hime5 monkey-test.probe-site.settle-milliseconds */
const SETTLE_MILLISECONDS = 300;

/** @hime5 monkey-test.probe-site.load-seconds */
const LOAD_SECONDS = 30;

/** @hime5 monkey-test.probe-site.visit */
type Visit = Readonly<{ page: Page; width: number; scheme: string; path: string }>;

const problemsIn = (
  visit: Visit,
  state: string,
  scripted: readonly string[],
): readonly LayoutProblem[] =>
  pipe(
    scripted,
    Arr.map((text) => ({
      width: visit.width,
      scheme: visit.scheme,
      state,
      path: visit.path,
      text,
    })),
  );

const evaluated = (page: Page, script: string): Effect.Effect<readonly string[]> =>
  inBrowser(() => page.evaluate<readonly string[]>(script)).pipe(
    Effect.orElseSucceed((): readonly string[] => []),
  );

const stateOf = Effect.fn("monkey.doc.state")(function* stateOf(
  input: Readonly<{ visit: Visit; state: string; scripts: readonly string[] }>,
) {
  const layout = yield* layoutProblemsOf(input.visit.page);
  const extra = yield* Effect.forEach(
    input.scripts,
    (script) => evaluated(input.visit.page, script),
    {
      concurrency: 1,
    },
  );
  return problemsIn(input.visit, input.state, [...layout, ...Arr.flatten(extra)]);
});

const present = (page: Page, selector: string): Effect.Effect<boolean> =>
  inBrowser(() => page.locator(selector).count()).pipe(
    Effect.map((count) => count > NONE),
    Effect.orElseSucceed(() => false),
  );

const click = (page: Page, selector: string): Effect.Effect<void> =>
  inBrowser(() => page.click(selector, { timeout: 5000 })).pipe(Effect.ignore);

const settle = (page: Page): Effect.Effect<void> =>
  inBrowser(() => page.waitForTimeout(SETTLE_MILLISECONDS)).pipe(Effect.ignore);

const navigationOpen = Effect.fn("monkey.doc.navigation")(function* navigationOpen(visit: Visit) {
  const toggle = "[data-nav-toggle]";
  yield* click(visit.page, toggle);
  yield* settle(visit.page);
  const found = yield* stateOf({
    visit,
    state: "with the navigation open",
    scripts: [navigationScript],
  });
  yield* click(visit.page, toggle);
  return found;
});

const searching = Effect.fn("monkey.doc.search")(function* searching(visit: Visit) {
  yield* click(visit.page, "[data-search-open]");
  yield* inBrowser(() =>
    visit.page.fill("dialog input", Str.repeat(SEARCH_QUERY_LENGTH)("a")),
  ).pipe(Effect.ignore);
  yield* settle(visit.page);
  const long = yield* stateOf({ visit, state: "with a very long search", scripts: [dialogScript] });
  yield* inBrowser(() => visit.page.fill("dialog input", "a")).pipe(Effect.ignore);
  yield* settle(visit.page);
  const many = yield* stateOf({
    visit,
    state: "with many search results",
    scripts: [dialogScript],
  });
  yield* inBrowser(() => visit.page.keyboard.press("Escape")).pipe(Effect.ignore);
  return [...long, ...many];
});

const visited = Effect.fn("monkey.doc.visit")(function* visited(visit: Visit) {
  const loaded = yield* inBrowser(() =>
    visit.page.goto(visit.path, {
      waitUntil: "load",
      timeout: Duration.toMillis(Duration.seconds(LOAD_SECONDS)),
    }),
  ).pipe(Effect.option);
  const resting = yield* stateOf({ visit, state: "at rest", scripts: [] });
  const shell = yield* present(visit.page, "[data-nav-toggle]");
  const navigation = yield* Bool.match(shell && visit.width <= NARROW_LIMIT, {
    onTrue: () => navigationOpen(visit),
    onFalse: () => Effect.succeed<readonly LayoutProblem[]>([]),
  });
  const search = yield* Bool.match(shell, {
    onTrue: () => searching(visit),
    onFalse: () => Effect.succeed<readonly LayoutProblem[]>([]),
  });
  return Bool.match(Option.isNone(loaded), {
    onTrue: () => resting,
    onFalse: () => [...resting, ...navigation, ...search],
  });
});

const probeWidth = Effect.fn("monkey.doc.width")(function* probeWidth(
  input: Readonly<{
    browser: Browser;
    root: string;
    paths: readonly string[];
    width: number;
    scheme: Scheme;
  }>,
) {
  const context = yield* inBrowser(() =>
    input.browser.newContext({
      baseURL: SERVED_ORIGIN,
      viewport: { width: input.width, height: HEIGHT },
      colorScheme: input.scheme,
    }),
  );
  yield* serveDirectory({ context, root: input.root });
  const page = yield* inBrowser(() => context.newPage());
  const found = yield* Effect.forEach(
    input.paths,
    (path) => visited({ page, width: input.width, scheme: input.scheme, path }),
    { concurrency: 1 },
  );
  yield* inBrowser(() => context.close()).pipe(Effect.ignore);
  return Arr.flatten(found);
});

const probeSite = Effect.fn("monkey.doc.site")(function* probeSite(
  input: Readonly<{ browser: Browser; root: string; paths: readonly string[] }>,
) {
  const plan = pipe(
    WIDTHS,
    Arr.flatMap((width) =>
      pipe(
        SCHEMES,
        Arr.map((scheme) => ({ width, scheme })),
      ),
    ),
  );
  const found = yield* Effect.forEach(plan, (step) => probeWidth({ ...input, ...step }), {
    concurrency: 1,
  });
  return Arr.flatten(found);
});

/** @internal */
export const probeBuiltSite = probeSite;
