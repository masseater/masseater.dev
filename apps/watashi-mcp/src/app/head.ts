import { Head } from "@effect/ui";
import { HtmlHead } from "@effect/ui/html";
import { siteHead } from "@masseater.dev/effect-ui";

import { NOT_FOUND } from "#/pages/not-found/index.ts";
import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

const SEPARATOR = " | ";

const rootHead: readonly HtmlHead.Entry[] = siteHead({
  name: SITE_NAME,
  extra: [HtmlHead.meta({ name: "robots", content: "noindex" })],
});

const titleOf = (route: AppRouteType): string =>
  AppRoute.match(route, {
    SignIn: () => SITE_NAME,
    Register: () => SITE_NAME,
    Consent: () => SITE_NAME,
    NotFound: () => `${NOT_FOUND}${SEPARATOR}${SITE_NAME}`,
  });

/** @stability experimental */
export const headOf = (route: AppRouteType): readonly HtmlHead.Entry[] => [
  ...rootHead,
  Head.title(titleOf(route)),
];
