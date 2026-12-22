import type { verbatim } from "@r_masseater/plover";
import { Option } from "effect";

import { messages } from "#/config/index.ts";
import { AppRoute, HOME, detailOf, sectionOf } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/**
 * @hime5 portal.shell.crumbs.crumb
 * @stability experimental
 */
export type Crumb = Readonly<{
  key: string;
  label: LocalizedText;
  to: Option.Option<AppRouteValue>;
}>;

const here = (key: string, label: LocalizedText): Crumb => ({ key, label, to: Option.none() });

/** @stability experimental */
export const crumbsOf = (route: AppRouteValue): readonly Crumb[] => {
  if (AppRoute.guards.Search(route)) {
    return [here("search", messages.text("search"))];
  }
  return Option.match(sectionOf(route), {
    onNone: () => [here(HOME.key, HOME.label())],
    onSome: ([group, item]) =>
      Option.match(detailOf(route), {
        onNone: () => [here(group.key, group.label()), here(item.key, item.label())],
        onSome: (detail) => [
          here(group.key, group.label()),
          { key: item.key, label: item.label(), to: Option.some(item.route) },
          here("detail", detail),
        ],
      }),
  });
};

/** @stability experimental */
export const titleOf = (route: AppRouteValue): Option.Option<LocalizedText> => {
  if (AppRoute.guards.Home(route)) {
    return Option.none();
  }
  if (AppRoute.guards.Search(route)) {
    return Option.some(messages.text("search"));
  }
  if (AppRoute.guards.NotFound(route)) {
    return Option.some(messages.text("notFoundTitle"));
  }
  return Option.match(sectionOf(route), {
    onNone: () => Option.none(),
    onSome: ([, item]) => Option.orElse(detailOf(route), () => Option.some(item.label())),
  });
};
