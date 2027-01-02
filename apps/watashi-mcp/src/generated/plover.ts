/// <reference path="../../node_modules/.plover/site-config.d.ts" />

import type { AppRoute as routes } from "#/routes/index.ts";

import type { app } from "#/app.ts";

/** @stability experimental */
export type { Register } from "@r_masseater/plover/register";

declare module "@r_masseater/plover/register" {
  interface Register {
    readonly remote: never;
    readonly server: never;
    readonly routes: typeof routes;
  }
}

/** @stability experimental */
export type App = typeof app;
