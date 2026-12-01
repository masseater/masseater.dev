import { Array as Arr, Option, Record as Rec, pipe } from "effect";
import type { Layer } from "effect";
import type { HttpRouter } from "effect/http";
import type { PageSources } from "security-headers";
import { securityHeadersFor } from "security-headers/http";

import { reportsPath } from "#/shared/config/index.ts";
import type { AnyApp } from "#/shared/model/index.ts";
import { base } from "#/shared/remotes/index.ts";

/** @msch plover-speculation-source */
const SPECULATION_RULES_SOURCE = "'inline-speculation-rules'";

type Declared = Pick<AnyApp, "csp" | "published">;

type Choose = (sources: PageSources) => readonly string[] | undefined;

const declaredIn =
  (pick: Choose) =>
  ({ csp }: Declared): Option.Option<readonly string[]> =>
    pipe(Option.fromNullishOr(csp), Option.flatMapNullishOr(pick));

const joined =
  (apps: readonly Declared[]) =>
  (pick: Choose): Option.Option<readonly string[]> => {
    const declared = pipe(apps, Arr.map(declaredIn(pick)), Arr.getSomes);
    return pipe(
      Option.liftPredicate(declared, Arr.isReadonlyArrayNonEmpty),
      Option.map(Arr.flatten),
    );
  };

const speculating = (apps: readonly Declared[]): Option.Option<readonly string[]> =>
  pipe(
    [SPECULATION_RULES_SOURCE],
    Option.liftPredicate(() =>
      pipe(
        apps,
        Arr.some(({ published }) => published === true),
      ),
    ),
  );

/**
 * The sources every app declares, joined, plus the inline speculation rules that a published app's
 * pages carry.
 *
 * @internal
 */
export const pageSourcesOf = (apps: readonly Declared[]): PageSources => {
  const all = joined(apps);
  return {
    ...Rec.getSomes({
      image: all((sources) => sources.image),
      frame: all((sources) => sources.frame),
      font: all((sources) => sources.font),
      script: speculating(apps),
    }),
    report: reportsPath(base),
  };
};

/** @internal */
export const pageSecurityFor = (
  apps: readonly Declared[],
): Layer.Layer<never, never, HttpRouter.HttpRouter> => securityHeadersFor(pageSourcesOf(apps));
