import { NOT_FOUND } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { AppRoute, HOME, detailOf, sectionOf } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

/**
 * @hime5 portal.shell.crumbs.crumb
 * @stability experimental
 */
export type Crumb = Readonly<{ label: string; to: Option.Option<AppRouteValue> }>;

const here = (label: string): Crumb => ({ label, to: Option.none() });

/** @hime5 portal.crumbs.search */
const SEARCH = "検索";

/** @stability experimental */
export const crumbsOf = (route: AppRouteValue): readonly Crumb[] => {
  if (AppRoute.guards.Search(route)) {
    return [here(SEARCH)];
  }
  return Option.match(sectionOf(route), {
    onNone: () => [here(HOME.label)],
    onSome: ([group, item]) =>
      Option.match(detailOf(route), {
        onNone: () => [here(group.label), here(item.label)],
        onSome: (detail) => [
          here(group.label),
          { label: item.label, to: Option.some(item.route) },
          here(detail),
        ],
      }),
  });
};

/** @stability experimental */
export const titleOf = (route: AppRouteValue): Option.Option<string> => {
  if (AppRoute.guards.Home(route)) {
    return Option.none();
  }
  if (AppRoute.guards.Search(route)) {
    return Option.some(SEARCH);
  }
  if (AppRoute.guards.NotFound(route)) {
    return Option.some(NOT_FOUND);
  }
  return Option.match(sectionOf(route), {
    onNone: () => Option.none(),
    onSome: ([, item]) => Option.orElse(detailOf(route), () => Option.some(item.label)),
  });
};
