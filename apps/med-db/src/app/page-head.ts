import type { PageHead } from "@masseater.dev/plover";

import { SITE_DESCRIPTION } from "#/shared/config/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

/** @stability experimental */
export const titled = (title: string, description: string) => (): PageHead => ({
  title,
  description,
});

/** @stability experimental */
export const numbered =
  (label: string) =>
  (route: Readonly<{ params: Readonly<{ id: number }> }> & AppRouteType): PageHead => ({
    title: `${label} ${route.params.id.toString()}`,
    description: SITE_DESCRIPTION,
  });
