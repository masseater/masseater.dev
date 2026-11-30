import { READ_ONLY, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Effect } from "effect";

import { provideRequests } from "#/entities/claude-request/index.ts";
import type { Register, RequestBindings } from "#/entities/claude-request/index.ts";
import { runTool } from "#/shared/api/index.ts";

import { ListSchedulesInput, SchedulesOutput } from "./schedule-output.ts";
import { scheduleViews } from "./schedule-views.ts";

export const registerScheduleTools = (bindings: RequestBindings): Register =>
  registeredTool(
    {
      name: "list_schedules",
      description:
        "List the schedules defined in the holon source, with their next and last runs. To change one, edit apps/holon-mcp/src/shared/config/schedules.ts and deploy.",
      inputSchema: toolSchemaOf(ListSchedulesInput),
      outputSchema: toolSchemaOf(SchedulesOutput),
      annotations: READ_ONLY,
    },
    () =>
      scheduleViews.pipe(
        Effect.map((schedules) => ({ schedules })),
        provideRequests(bindings),
        runTool({ count: ({ schedules }) => schedules.length }),
      ),
  );
