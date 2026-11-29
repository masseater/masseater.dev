import { Head } from "@effect/ui";
import type { HtmlHead } from "@effect/ui/html";
import { siteHead } from "@masseater.dev/effect-ui";

import { AppRoute, notFound, siteName } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/config/index.ts";

const rootHead: readonly HtmlHead.Entry[] = siteHead({ name: siteName, extra: [] });

const SEPARATOR = " | ";

const titleOf = (route: AppRouteType): string =>
  AppRoute.match(route, {
    Demo: () => siteName,
    NotFound: () => `${notFound.title}${SEPARATOR}${siteName}`,
    Unknown: () => `${notFound.title}${SEPARATOR}${siteName}`,
  });

/** @stability experimental */
export const headOf = (route: AppRouteType): readonly HtmlHead.Entry[] => [
  ...rootHead,
  Head.title(titleOf(route)),
];
