import { Array as Arr, Option, Order, Schema, pipe } from "effect";

import { Windows } from "#/measure-claude-usage/index.ts";

/** @hime5 repositories.usage.unused */
const UNUSED = 0;

/** @hime5 repositories.usage.full */
const FULL = 1;

/** @hime5 repositories.usage.usage */
export const Usage = Schema.Struct({ ...Windows.fields, readAt: Schema.Finite });

/** @hime5 repositories.usage.window */
type Window = Option.Option.Value<UsageValue["fiveHour"]>;

/** @hime5 repositories.usage.usage-type */
type UsageValue = typeof Usage.Type;

const usedIn =
  (now: number) =>
  ({ used, resetsAt }: Window): number => {
    if (resetsAt <= now) {
      return UNUSED;
    }
    return used;
  };

const mostUsed = ({ fiveHour, sevenDay }: UsageValue, now: number): Option.Option<number> =>
  pipe(
    [fiveHour, sevenDay],
    Arr.getSomes,
    Arr.map(usedIn(now)),
    Arr.match({
      onEmpty: () => Option.none<number>(),
      onNonEmpty: (used) => Option.some(Arr.max(used, Order.Number)),
    }),
  );

export const usedOf = (usage: Option.Option<UsageValue>, now: number): number =>
  pipe(
    usage,
    Option.flatMap((read) => mostUsed(read, now)),
    Option.getOrElse(() => FULL),
  );

export const isFull = (usage: Option.Option<UsageValue>, now: number): boolean =>
  pipe(
    usage,
    Option.flatMap((read) => mostUsed(read, now)),
    Option.exists((used) => used >= FULL),
  );
