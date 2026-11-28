import {
  OVERWRITE,
  READ_ONLY,
  clientOf,
  one,
  registeredTool,
  toolSchemaOf,
} from "@masseater.dev/mcp-tool-call";
import { Effect, pipe } from "effect";

import { runTool } from "#/shared/api/index.ts";

import { ListSchedulesInput, SaveScheduleInput } from "./claude-request-input.ts";
import { ScheduleOutput, SchedulesOutput } from "./claude-request-output.ts";
import type { Provide, Register } from "./request-services.ts";
import { scheduleViewOf, scheduleViews } from "./schedule-views.ts";
import { saveSchedule } from "./schedules.ts";

const registerListSchedules = (provide: Provide): Register =>
  registeredTool(
    {
      name: "list_schedules",
      description:
        "List the schedules that send requests to the owner's projects, with their next and last runs.",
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

const registerSaveSchedule = (provide: Provide): Register =>
  registeredTool(
    {
      name: "save_schedule",
      description:
        "Create a schedule or change the given fields of one. At each cron time it queues its prompt as a request for its project.",
      inputSchema: toolSchemaOf(SaveScheduleInput),
      outputSchema: toolSchemaOf(ScheduleOutput),
      annotations: OVERWRITE,
    },
    (input, ctx) =>
      saveSchedule({ input, changedBy: clientOf(ctx) }).pipe(
        Effect.flatMap(({ id }) => scheduleViewOf(id)),
        provide,
        runTool({ count: one }),
      ),
  );

export const registerScheduleTools =
  (provide: Provide): Register =>
  (server) =>
    pipe(server, registerListSchedules(provide), registerSaveSchedule(provide));
