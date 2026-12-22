import type { ScheduleViewSchema } from "@masseater.dev/portal-protocol";
import { formatDateTime, formatList, verbatim } from "@r_masseater/plover";
import { Array as Arr, DateTime, Option, pipe } from "effect";

import { messages } from "#/config/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type ScheduleView = typeof ScheduleViewSchema.Type;

/** @hime5 portal.when.week */
const WEEK = { sunday: 1_672_531_200_000, day: 86_400_000 } as const;

const weekdayName = (day: number): LocalizedText =>
  formatDateTime(DateTime.makeUnsafe(WEEK.sunday + day * WEEK.day), {
    timeZone: "UTC",
    weekday: "short",
  });

/** @stability experimental */
export const dayLabelOf = ({ weekdays }: Pick<ScheduleView, "weekdays">): LocalizedText =>
  Arr.match(weekdays, {
    onEmpty: () => messages.text("everyDay"),
    onNonEmpty: (days) =>
      pipe(
        days,
        Arr.map((day) => weekdayName(day)),
        (names) => formatList(names),
        (names) => messages.text("everyWeek", { days: names }),
      ),
  });

/** @stability experimental */
export const timesLabelOf = ({ times }: Pick<ScheduleView, "times">): LocalizedText =>
  verbatim(pipe(times, Arr.join(" / ")));

/** @stability experimental */
export const modelLabelOf = ({ model }: Pick<ScheduleView, "model">): LocalizedText =>
  Option.match(Option.fromNullOr(model), {
    onNone: () => messages.text("defaultModel"),
    onSome: (name) => verbatim(name),
  });
