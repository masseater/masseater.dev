import { attempt, served } from "#/shared/api/index.server.ts";

import { ReadSchedule } from "./read-schedule.ts";
import { ReadSchedules } from "./read-schedules.ts";

/** @stability experimental */
export const ReadSchedulesLive = ReadSchedules.toLayer(
  served(() => attempt(({ SCHEDULES }) => SCHEDULES.list())),
);

/** @stability experimental */
export const ReadScheduleLive = ReadSchedule.toLayer(
  served(({ id }: Readonly<{ id: string }>) => attempt(({ SCHEDULES }) => SCHEDULES.get(id))),
);
