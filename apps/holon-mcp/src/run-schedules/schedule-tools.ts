import { readOnlyHints, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Effect } from "effect";

import { runTool } from "#/api/index.ts";
import { provideRequests } from "#/claude-request/index.ts";
import type { Register, RequestBindings } from "#/claude-request/index.ts";

import { ListSchedulesInput, SchedulesOutput } from "./schedule-output.ts";
import { scheduleViews } from "./schedule-views.ts";

export const registerScheduleTools = (bindings: RequestBindings): Register =>
  registeredTool(
    {
      name: "list_schedules",
      description:
        "List the schedules defined in the holon source, with their next and last runs. To change one, edit apps/holon-mcp/src/config/schedules.ts and deploy.",
      inputSchema: toolSchemaOf(ListSchedulesInput),
      outputSchema: toolSchemaOf(SchedulesOutput),
      annotations: readOnlyHints(),
    },
    () =>
      scheduleViews.pipe(
        Effect.map((schedules) => ({ schedules })),
        provideRequests(bindings),
        runTool({ count: ({ schedules }) => schedules.length }),
      ),
  );
