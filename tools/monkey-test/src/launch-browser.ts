import { Effect } from "effect";
import type { Scope } from "effect";
import { chromium } from "playwright";
import type { Browser } from "playwright";

/** @hime5 monkey-test.browser.launched */
const launched: Effect.Effect<Browser, never, Scope.Scope> = Effect.acquireRelease(
  Effect.promise(() => chromium.launch({ channel: "chrome" })),
  (browser) => Effect.promise(() => browser.close()),
);

/** @hime5 monkey-test.browser.launch-browser */
export const launchBrowser = launched;
