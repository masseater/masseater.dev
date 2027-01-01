import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import type { Windows } from "./reading.ts";

/** @hime5 repositories.read-windows.milliseconds */
const MILLISECONDS = 1000;

/** @hime5 repositories.read-windows.reported */
const Reported = Schema.Struct({ utilization: Schema.Finite, resetsAt: Schema.Finite });

/** @hime5 repositories.read-windows.maybe-reported */
const MaybeReported = Schema.OptionFromOptionalNullOr(Reported);

/** @hime5 repositories.read-windows.rate-limit-info */
const RateLimitInfo = Schema.Struct({
  unifiedWindows: Schema.Struct({ five_hour: MaybeReported, seven_day: MaybeReported }),
});

/** @hime5 repositories.read-windows.rate-limit-event */
const RateLimitEvent = Schema.fromJsonString(
  Schema.Struct({ type: Schema.Literal("rate_limit_event"), rate_limit_info: RateLimitInfo }),
);

const decodeEvent = Schema.decodeOption(RateLimitEvent);

/** @hime5 repositories.read-windows.unread */
const UNREAD: typeof Windows.Type = { fiveHour: Option.none(), sevenDay: Option.none() };

const windowOf = (
  reported: Option.Option<typeof Reported.Type>,
): (typeof Windows.Type)["fiveHour"] =>
  pipe(
    reported,
    Option.map(({ utilization, resetsAt }) => ({
      used: utilization,
      resetsAt: resetsAt * MILLISECONDS,
    })),
  );

export const readWindows = (output: string): typeof Windows.Type =>
  pipe(
    Str.split("\n")(output),
    Arr.map((line) => decodeEvent(line)),
    Arr.getSomes,
    Arr.last,
    Option.match({
      onNone: () => UNREAD,
      onSome: ({ rate_limit_info: { unifiedWindows } }) => ({
        fiveHour: windowOf(unifiedWindows.five_hour),
        sevenDay: windowOf(unifiedWindows.seven_day),
      }),
    }),
  );
