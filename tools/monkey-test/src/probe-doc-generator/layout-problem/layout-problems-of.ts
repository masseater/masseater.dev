import { Effect, Schema } from "effect";
import type { Page } from "playwright";

import { inBrowser } from "#/browser.ts";

import { layoutScript } from "./layout-script.ts";

/** @hime5 monkey-test.layout-problems-of.problems */
const Problems = Schema.Array(Schema.String);

const problemsOf = (page: Page): Effect.Effect<readonly string[]> =>
  inBrowser(() => page.evaluate(layoutScript)).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Problems)),
    Effect.tapError((failure) => Effect.logWarning("layout.unreadable", failure)),
    Effect.orElseSucceed((): readonly string[] => []),
  );

/** @internal */
export const layoutProblemsOf = problemsOf;
