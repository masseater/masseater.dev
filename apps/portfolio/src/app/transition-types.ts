import { Array as Arr, Option, String as Str, pipe } from "effect";

import { AppRoute, internalSections, sectionPath } from "#/shared/config/index.ts";
import type { AppRouteValue } from "#/shared/config/index.ts";

/** @hime5 portfolio.transition-types.section-paths */
const sectionPaths = pipe(internalSections, Arr.map(sectionPath));

const sectionIndex = (route: AppRouteValue): Option.Option<number> => {
  const pathname = AppRoute.printPath(route);
  return Arr.findFirstIndex(
    sectionPaths,
    (path) => pathname === path || Str.startsWith(`${path}/`)(pathname),
  );
};

const direction = (from: number, to: number): string => {
  if (to > from) {
    return "forward";
  }
  if (to < from) {
    return "backward";
  }
  return "drift";
};

/** @stability experimental */
export const transitionTypes = (from: AppRouteValue, to: AppRouteValue): readonly string[] =>
  Option.match(Option.all([sectionIndex(from), sectionIndex(to)]), {
    onNone: () => ["drift"],
    onSome: ([before, after]) => [direction(before, after)],
  });
