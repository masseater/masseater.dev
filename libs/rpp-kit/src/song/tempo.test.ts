import { it } from "@effect/vitest";
import { Array as Arr, Schema, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { parseRpp } from "./parse.ts";
import { readSong } from "./read.ts";
import { mismatchesOf, songOf } from "./song.fixture.ts";
import { tempoMapOf } from "./tempo.ts";
import type { TempoMap } from "./tempo.ts";

test("テンポの線の段差となめらかな変化をまたいで、MIDI のノートを秒に直す", () =>
  expect(mismatchesOf({ rpp: "case_b.rpp", truth: "truth_b.json" })).resolves.toStrictEqual([]));

test("テンポの線があれば、tempo は線の最初の点に合わせ、線を tempoMap に出す", () =>
  expect(songOf("case_b.rpp")).resolves.toMatchObject({
    tempo: { bpm: 120, numerator: 4, denominator: 4 },
    tempoMap: [
      { time: 0, bpm: 120, numerator: 4, denominator: 4, shape: "square" },
      { time: 4, bpm: 90, numerator: 4, denominator: 4, shape: "square" },
      { time: 8, bpm: 100, numerator: 4, denominator: 4, shape: "linear" },
      { time: 12, bpm: 140, numerator: 4, denominator: 4, shape: "square" },
    ],
  }));

test("TEMPO 行とテンポの線が食い違えば、テンポの線を使う", () => {
  const source = `<REAPER_PROJECT 0.1 7.0 0
  TEMPO 75 4 4 0
  <TEMPOENVEX
    PT 0 128 1 524291 0 1
  >
>
`;

  expect(readSong(source)).toMatchObject({
    tempo: { bpm: 128, numerator: 3, denominator: 8 },
    tempoMap: [{ time: 0, bpm: 128, numerator: 3, denominator: 8, shape: "square" }],
  });
});

/** @hime5 rpp-kit.tempo.test.min-gap */
const MIN_GAP = 0;

/** @hime5 rpp-kit.tempo.test.max-gap */
const MAX_GAP = 8;

/** @hime5 rpp-kit.tempo.test.min-bpm */
const MIN_BPM = 30;

/** @hime5 rpp-kit.tempo.test.max-bpm */
const MAX_BPM = 300;

/** @hime5 rpp-kit.tempo.test.max-points */
const MAX_POINTS = 12;

/** @hime5 rpp-kit.tempo.test.probe-count */
const PROBE_COUNT = 40;

/** @hime5 rpp-kit.tempo.test.step-seconds */
const STEP_SECONDS = 0.5;

/** @hime5 rpp-kit.tempo.test.tolerance */
const TOLERANCE = 1e-6;

/** @hime5 rpp-kit.tempo.test.first */
const FIRST = 0;

/** @hime5 rpp-kit.tempo.test.next */
const NEXT = 1;

/** @hime5 rpp-kit.tempo.test.separator */
const SEPARATOR = "\n";

/** @hime5 rpp-kit.tempo.test.linear */
const LINEAR = 0;

/** @hime5 rpp-kit.tempo.test.square */
const SQUARE = 1;

/** @hime5 rpp-kit.tempo.test.shapes */
const SHAPES = [LINEAR, SQUARE] as const;

/** @hime5 rpp-kit.tempo.test.gaps */
const GAPS = Schema.isBetween({ minimum: MIN_GAP, maximum: MAX_GAP });

/** @hime5 rpp-kit.tempo.test.bpms */
const BPMS = Schema.isBetween({ minimum: MIN_BPM, maximum: MAX_BPM });

/** @hime5 rpp-kit.tempo.test.tempo-points */
const TempoPoints = Schema.NonEmptyArray(
  Schema.Struct({
    gap: Schema.Int.check(GAPS),
    bpm: Schema.Int.check(BPMS),
    shape: Schema.Literals(SHAPES),
  }),
).check(Schema.isMaxLength(MAX_POINTS));

type PointSpec = (typeof TempoPoints.Type)[number];

/** @hime5 rpp-kit.tempo.test.seconds-to-probe */
const SECONDS_TO_PROBE = Arr.makeBy(PROBE_COUNT, (index) => index * STEP_SECONDS);

const tempoMapOfPoints = (points: readonly PointSpec[]): TempoMap => {
  const times = Arr.scan(points, FIRST, (time, { gap }) => time + gap * STEP_SECONDS);
  const lines = pipe(
    points,
    Arr.map(({ bpm, shape }, index) => `    PT ${times[index]} ${bpm} ${shape}`),
  );
  const source = Arr.join(
    ["<REAPER_PROJECT 0.1 7.0 0", "  TEMPO 120 4 4 0", "  <TEMPOENVEX", ...lines, "  >", ">", ""],
    SEPARATOR,
  );
  const parsed = parseRpp(source);
  if (parsed.status === "error") {
    throw new Error(parsed.error.message);
  }
  return tempoMapOf(parsed.root);
};

it.prop(
  "テンポの線がどんな形でも、秒から拍へ有限で減らない写像になる",
  { points: TempoPoints },
  ({ points }) => {
    const beats = pipe(SECONDS_TO_PROBE, Arr.map(tempoMapOfPoints(points).beatAt));
    return (
      pipe(beats, Arr.every(Number.isFinite)) &&
      pipe(
        Arr.zip(beats, Arr.drop(beats, NEXT)),
        Arr.every(([before, after]) => after >= before - TOLERANCE),
      )
    );
  },
);

it.prop(
  "テンポの線がどんな形でも、秒を拍にして秒へ戻すと元の秒になる",
  { points: TempoPoints },
  ({ points }) => {
    const map = tempoMapOfPoints(points);
    return pipe(
      SECONDS_TO_PROBE,
      Arr.every((seconds) => Math.abs(map.secondsAt(map.beatAt(seconds)) - seconds) < TOLERANCE),
    );
  },
);
