import { DateTime } from "effect";

import { PLAY_AT } from "#/shared/config/index.ts";

/** @hime5 three-twelve.play-time.late-start */
const LATE_START = { minutes: 10 } as const;

export const nextPlayAt = (now: DateTime.Utc): number => {
  const today = DateTime.setParts(now, {
    hour: PLAY_AT.hour,
    minute: PLAY_AT.minute,
    second: 0,
    millisecond: 0,
  });
  const missed = today.pipe(DateTime.add(LATE_START), DateTime.isLessThan(now));
  return today.pipe(DateTime.add({ days: Number(missed) }), DateTime.toEpochMillis);
};
