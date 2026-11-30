import type { app } from "#/app/app.ts";

/** @stability experimental */
export type { Register } from "@masseater.dev/plover/register";

declare module "@masseater.dev/plover/register" {
  interface Register {
    readonly remote: never;
    readonly server: never;
  }
}

/** @stability experimental */
export type App = typeof app;
