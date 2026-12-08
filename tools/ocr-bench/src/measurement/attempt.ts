import { Duration, Effect } from "effect";

export type Attempt<Value> =
  | Readonly<{ status: "done"; value: Value }>
  | Readonly<{ status: "failed"; reason: string }>;

export interface Timed<Value> {
  readonly seconds: number;
  readonly attempt: Attempt<Value>;
}

/** @hime5 ocr-bench.attempt.nothing */
const NOTHING = 0;

export const timed = <Value, Failure extends Readonly<{ reason: string }>, Requirements>(
  effect: Effect.Effect<Value, Failure, Requirements>,
): Effect.Effect<Timed<Value>, never, Requirements> =>
  effect.pipe(
    Effect.match({
      onSuccess: (value): Attempt<Value> => ({ status: "done", value }),
      onFailure: ({ reason }): Attempt<Value> => ({ status: "failed", reason }),
    }),
    Effect.timed,
    Effect.map(([duration, attempt]) => ({ seconds: Duration.toSeconds(duration), attempt })),
  );

export const skipped = <Value>(reason: string): Timed<Value> => ({
  seconds: NOTHING,
  attempt: { status: "failed", reason },
});

export const costOf = (attempt: Attempt<Readonly<{ costUsd: number }>>): number => {
  if (attempt.status === "done") {
    return attempt.value.costUsd;
  }
  return NOTHING;
};
