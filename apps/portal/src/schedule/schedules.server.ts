import { attempt, served } from "#/api/index.server.ts";

import { ReadSchedule } from "./read-schedule.ts";
import { ReadSchedules } from "./read-schedules.ts";

/**
 * @hime5 portal.schedules.server.read-schedules-live
 * @stability experimental
 */
export const ReadSchedulesLive = ReadSchedules.toLayer(
  served(() => attempt(({ SCHEDULES }) => SCHEDULES.list())),
);

/**
 * @hime5 portal.schedules.server.read-schedule-live
 * @stability experimental
 */
export const ReadScheduleLive = ReadSchedule.toLayer(
  served(({ id }: Readonly<{ id: string }>) => attempt(({ SCHEDULES }) => SCHEDULES.get(id))),
);
