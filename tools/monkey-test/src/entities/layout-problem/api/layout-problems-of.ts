import { Effect, Schema } from "effect";
import type { Page } from "playwright";

import { layoutScript } from "#/entities/layout-problem/model/layout-script.ts";
import { inBrowser } from "#/shared/lib/browser.ts";

const Problems = Schema.Array(Schema.String);

const problemsOf = (page: Page): Effect.Effect<readonly string[]> =>
  inBrowser(() => page.evaluate(layoutScript)).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Problems)),
    Effect.orElseSucceed((): readonly string[] => []),
  );

/** @internal */
export const layoutProblemsOf = problemsOf;
