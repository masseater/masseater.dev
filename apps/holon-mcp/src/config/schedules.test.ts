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

/** @hime5 holon-mcp.schedules.test.shape */
const SHAPE =
  /^目的：[^\n]+\n読むもの：[^\n]+\nやること：[^\n]+\n報告：[^\n]+\n完了：[^\n]+このスレッドが resolve されている。$/u;

it("指示文はすべて、目的、読むもの、やること、報告、完了の 5 行の型に沿う", () => {
  const off = pipe(
    SCHEDULES,
    Arr.filter(({ prompt }) => !SHAPE.test(prompt)),
    Arr.map(({ id }) => id),
  );

  expect(off).toStrictEqual([]);
});
