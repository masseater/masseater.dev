import { expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Schema, pipe } from "effect";

import { ScheduleFields } from "./schedule-definition.ts";
import { SCHEDULES } from "./schedules.ts";

const decode = Schema.decodeUnknownEffect(Schema.Array(ScheduleFields));

it.effect("定義はすべて、cron と時間帯と id の形を満たす", () =>
  Effect.gen(function* decoded() {
    const found = yield* decode(SCHEDULES);
    expect(found).toStrictEqual(SCHEDULES);
  }),
);

it("id は重ならない", () => {
  const ids = pipe(
    SCHEDULES,
    Arr.map(({ id }) => id),
  );
  expect(Arr.dedupe(ids)).toStrictEqual(ids);
});
