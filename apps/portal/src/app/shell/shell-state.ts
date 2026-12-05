import { Option, Schema } from "effect";

import type { AppRouteValue } from "#/shared/routes/index.ts";

/** @stability experimental */
export const SidebarSchema = Schema.Union([
  Schema.Struct({ status: Schema.Literal("expanded") }),
  Schema.Struct({ status: Schema.Literal("collapsed"), tip: Schema.Option(Schema.String) }),
]);

/** @stability experimental */
export type Sidebar = typeof SidebarSchema.Type;

/** @stability experimental */
export const sidebarOf = (open: boolean): Sidebar => {
  if (open) {
    return { status: "expanded" };
  }
  return { status: "collapsed", tip: Option.none() };
};

/** @stability experimental */
export const isOpen = (sidebar: Sidebar): boolean => sidebar.status === "expanded";

/** @stability experimental */
export type ShellState = Readonly<{
  route: AppRouteValue;
  sidebar: Sidebar;
  width: number;
  menu: boolean;
}>;
