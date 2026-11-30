import { pages } from "@masseater.dev/plover";

import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./root.ts";

/** @stability experimental */
export const app = pages({ root: App, routes: AppRoute });
