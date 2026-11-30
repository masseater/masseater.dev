import type { Option } from "effect";

import type { AppRouteValue } from "#/shared/routes/index.ts";

/** @stability experimental */
export type ShellState = Readonly<{
  route: AppRouteValue;
  open: boolean;
  width: number;
  menu: boolean;
  tip: Option.Option<string>;
}>;
