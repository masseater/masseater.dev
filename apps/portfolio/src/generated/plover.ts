import type { app } from "#/app.ts";
import type { theme } from "#/theme.ts";

/** @stability experimental */
export type { Register } from "@r_masseater/plover/register";

declare module "@r_masseater/plover/register" {
  interface Register {
    readonly remote: never;
    readonly server: never;
    readonly theme: typeof theme;
  }
}

/** @stability experimental */
export type App = typeof app;
