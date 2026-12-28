import { Context } from "effect";

import type { ScheduleDefinition } from "./schedule-definition.ts";

/** @hime5 holon-mcp.schedules.schedules */
export const Schedules = Context.Reference<readonly ScheduleDefinition[]>("holon-mcp/Schedules", {
  defaultValue: () => [],
});
