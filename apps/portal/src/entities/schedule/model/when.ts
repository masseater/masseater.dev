import type { ScheduleView } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, pipe } from "effect";

const WEEKDAY_NAMES = ["日", "月", "火", "水", "木", "金", "土"] as const;

const ENABLED: Readonly<Record<"true" | "false", string>> = { true: "有効", false: "停止" };

export const stateLabelOf = ({ enabled }: Pick<ScheduleView, "enabled">): string =>
  ENABLED[`${enabled}`];

export const dayLabelOf = ({ weekdays }: Pick<ScheduleView, "weekdays">): string =>
  Arr.match(weekdays, {
    onEmpty: () => "毎日",
    onNonEmpty: (days) =>
      `毎週${pipe(
        days,
        Arr.map((day) => Arr.get(WEEKDAY_NAMES, day)),
        Arr.getSomes,
        Arr.join("・"),
      )}曜`,
  });

export const timesLabelOf = ({ times }: Pick<ScheduleView, "times">): string =>
  pipe(times, Arr.join(" / "));

const DEFAULT_MODEL = "既定";

export const modelLabelOf = ({ model }: Pick<ScheduleView, "model">): string =>
  pipe(
    Option.fromNullOr(model),
    Option.getOrElse(() => DEFAULT_MODEL),
  );
