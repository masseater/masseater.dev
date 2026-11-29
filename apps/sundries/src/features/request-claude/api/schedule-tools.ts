import { READ_ONLY, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import { Effect } from "effect";

import { runTool } from "#/shared/api/index.ts";

import { ListSchedulesInput } from "./claude-request-input.ts";
import { SchedulesOutput } from "./claude-request-output.ts";
import type { Provide, Register } from "./request-services.ts";
import { scheduleViews } from "./schedule-views.ts";

export const registerScheduleTools = (provide: Provide): Register =>
  registeredTool(
    {
      name: "list_schedules",
      description:
        "List the schedules defined in the sundries source, with their next and last runs. To change one, edit apps/sundries/src/shared/config/schedules.ts and deploy.",
      inputSchema: toolSchemaOf(ListSchedulesInput),
      outputSchema: toolSchemaOf(SchedulesOutput),
      annotations: READ_ONLY,
    },
    () =>
      scheduleViews.pipe(
        Effect.map((schedules) => ({ schedules })),
        provide,
        runTool({ count: ({ schedules }) => schedules.length }),
      ),
  );
