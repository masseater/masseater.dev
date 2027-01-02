import { DateTime, Option, String as Str, pipe } from "effect";

/** @hime5 portal.jst-minute.start */
const START = 0;

/** @hime5 portal.jst-minute.minute-end */
const MINUTE_END = 16;

/** @hime5 portal.jst-minute.jst */
const JST = { hours: 9 } as const;

export const jstMinute = (iso: string): string =>
  pipe(
    DateTime.make(iso),
    Option.map((time) =>
      pipe(
        time,
        DateTime.add(JST),
        DateTime.formatIso,
        Str.slice(START, MINUTE_END),
        Str.replace("T", " "),
      ),
    ),
    Option.getOrElse(() => iso),
  );
