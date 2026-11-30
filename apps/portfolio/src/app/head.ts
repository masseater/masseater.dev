import type { AppRouteValue } from "#/shared/config/index.ts";
import type { PageHead } from "#/shared/lib/index.ts";

import { pageHeadOf } from "./page-head.ts";
import { resolve } from "./resolve.ts";
import { rootHead } from "./root-head.ts";

/** @stability experimental */
export const headOf = (route: AppRouteValue): PageHead => [
  ...rootHead,
  ...pageHeadOf(resolve(route)),
];
