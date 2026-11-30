import type { Html } from "@effect/ui/html";
import { NotFoundHeading } from "@masseater.dev/effect-ui";

import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";

import { lifePages } from "./life-pages.ts";
import { memoPages } from "./memo-pages.ts";
import type { PageView } from "./mount-page.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import { toolPages } from "./tool-pages.ts";

/** @stability experimental */
export const pageOf = (html: Html.H<ShellMessageValue>, route: AppRouteValue): PageView =>
  AppRoute.match(route, {
    ...toolPages(html),
    ...memoPages(html),
    ...lifePages(html),
    NotFound: () => NotFoundHeading(html),
    Unknown: () => NotFoundHeading(html),
  });
