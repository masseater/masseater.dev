import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import { Effect } from "effect";
import type { Browser } from "playwright-core";
import { expect, test } from "vite-plus/test";

import { theme } from "./theme.ts";

const { built, withMiniflare, withBrowser } = ploverTodo;

/** @hime5 plover-todo.theme.test.painted */
type Painted = Readonly<{
  page: string;
  themed: string;
  parts: number;
  classed: number;
  painted: number;
}>;

const READ = (): Painted => {
  const probe = document.createElement("div");
  probe.style.background = "var(--ds-bg)";
  document.body.appendChild(probe);
  const themed = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const button = document.querySelector('[data-slot="button"]');
  return {
    page: getComputedStyle(document.documentElement).backgroundColor,
    themed,
    parts: document.querySelectorAll("[data-slot]").length,
    classed: document.querySelectorAll("body [class]").length,
    painted: button === null ? 0 : getComputedStyle(button).backgroundColor.length,
  };
};

const paintedIn = (
  browser: Browser,
  url: URL,
  colorScheme: "light" | "dark",
): Effect.Effect<Painted> =>
  Effect.promise(async () => {
    const page = await browser.newPage({ colorScheme });
    await page.goto(url.href, { waitUntil: "networkidle" });
    const painted = await page.evaluate(READ);
    await page.close();
    return painted;
  });

test("the page is painted only with the parts and the theme plover generates, in light and in dark", () =>
  Effect.gen(function* painted() {
    yield* built;
    const miniflare = yield* withMiniflare;
    const url = yield* Effect.promise(() => miniflare.ready);
    const browser = yield* withBrowser;
    const light = yield* paintedIn(browser, url, "light");
    const dark = yield* paintedIn(browser, url, "dark");

    expect(theme.colorScheme).toBe("light dark");
    expect({
      light: { follows: light.page === light.themed, classed: light.classed },
      dark: { follows: dark.page === dark.themed, classed: dark.classed },
      switched: light.page !== dark.page,
    }).toStrictEqual({
      light: { follows: true, classed: 0 },
      dark: { follows: true, classed: 0 },
      switched: true,
    });
    expect(light.parts).toBeGreaterThan(0);
    expect(light.painted).toBeGreaterThan(0);
  }).pipe(Effect.scoped, Effect.provide(nodeServices), Effect.runPromise));
