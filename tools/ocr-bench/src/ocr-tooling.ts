import { Config, Effect, Option } from "effect";
import type { Scope } from "effect";
import { chromium } from "playwright-core";
import type { Browser } from "playwright-core";

const CHROMIUM = "/opt/pw-browsers/chromium";

const executablePathOf: Effect.Effect<string> = Config.option(
  Config.NonEmptyString("CHROME_PATH"),
).pipe(
  Effect.map(Option.getOrElse(() => CHROMIUM)),
  Effect.orElseSucceed(() => CHROMIUM),
);

export const launchBrowser: Effect.Effect<Browser, never, Scope.Scope> = Effect.acquireRelease(
  executablePathOf.pipe(
    Effect.flatMap((executablePath) => Effect.promise(() => chromium.launch({ executablePath }))),
  ),
  (opened) => Effect.promise(() => opened.close()),
);
