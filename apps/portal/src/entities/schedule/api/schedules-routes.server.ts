import { Schema } from "effect";

import { attempt, createRouter, respond } from "#/shared/api/index.server.ts";

const ScheduleKey = Schema.Struct({ id: Schema.String });

export const schedulesRoutes = createRouter("/api/schedules")
  .get("/", ({ request }) => respond(request)(attempt(({ SCHEDULES }) => SCHEDULES.list())))
  .get(
    "/:id",
    ({ params, request }) => respond(request)(attempt(({ SCHEDULES }) => SCHEDULES.get(params.id))),
    { params: Schema.toStandardSchemaV1(ScheduleKey) },
  );

export type SchedulesRoutes = typeof schedulesRoutes;
