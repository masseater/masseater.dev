import { describe, expect, it } from "@effect/vitest";
import { Effect, pipe, Option, Schema, Duration, Array as Arr, Record as Rec } from "effect";
import type { Cause, Scope } from "effect";

import { MODEL_NAMES } from "#/config/index.ts";
import { EXPRESSION } from "#/expressions.ts";
import { VOWELS } from "#/vowels.ts";

import noise from "./noise.json";
import { VIEW_SIZE } from "./view-size.ts";

/** @hime5 utsushimi.compare.test.frame */
interface Frame {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

const taggedError = Schema.TaggedError;

class CaptureError extends taggedError<CaptureError, { readonly brand: unique symbol }>()(
  "CaptureError",
  {
    url: Schema.String,
    reason: Schema.String,
  },
) {}

type ModelName = (typeof MODEL_NAMES)[number];

/** @hime5 utsushimi.compare.test.pose */
interface Pose {
  readonly id: string;
  readonly query: string;
}

/** @hime5 utsushimi.compare.test.target */
interface Target {
  readonly model: ModelName;
  readonly pose: Pose;
}

/** @hime5 utsushimi.compare.test.first-index */
const FIRST_INDEX = 0;

/** @hime5 utsushimi.compare.test.last-direction */
const LAST_DIRECTION = 8;

/** @hime5 utsushimi.compare.test.static-seconds */
const STATIC_SECONDS = 2;

const staticPose = (id: string, query: string): Pose => ({
  id,
  query: `${query}&sim=${STATIC_SECONDS}`,
});

const EXPRESSIONS = [
  EXPRESSION.normal,
  EXPRESSION.smile,
  EXPRESSION.laugh,
  EXPRESSION.yay,
  EXPRESSION.grin,
  EXPRESSION.smirk,
  EXPRESSION.wink,
  EXPRESSION.closedEyes,
  EXPRESSION.surprised,
  EXPRESSION.blank,
  EXPRESSION.stare,
  EXPRESSION.angry,
  EXPRESSION.troubled,
  EXPRESSION.catMouth,
  EXPRESSION.shy,
  EXPRESSION.scorn,
  EXPRESSION.pale,
  EXPRESSION.heart,
  EXPRESSION.sparkle,
  EXPRESSION.dizzy,
  EXPRESSION.dark,
  EXPRESSION.tehe,
] as const;

/** @hime5 utsushimi.compare.test.demo-middle */
const DEMO_MIDDLE = 7.5;

/** @hime5 utsushimi.compare.test.demo-late */
const DEMO_LATE = 13;

/** @hime5 utsushimi.compare.test.demo-seconds */
const DEMO_SECONDS = [STATIC_SECONDS, DEMO_MIDDLE, DEMO_LATE] as const;

/** @hime5 utsushimi.compare.test.poses */
const POSES: readonly Pose[] = [
  ...pipe(
    Arr.range(FIRST_INDEX, LAST_DIRECTION),
    Arr.map((direction) => staticPose(`dir-${direction}`, `dir=${direction}`)),
  ),
  ...pipe(
    EXPRESSIONS,
    Arr.map((name) => staticPose(`exp-${name}`, `exp=${encodeURIComponent(name)}`)),
  ),
  ...pipe(
    VOWELS,
    Arr.map((vowel) => staticPose(`vowel-${vowel}`, `vowel=${vowel}`)),
  ),
  staticPose("hair-off", "hair=0"),
  ...pipe(
    DEMO_SECONDS,
    Arr.map((seconds) => ({ id: `demo-${seconds}`, query: `mode=demo&sim=${seconds}` })),
  ),
];

const mount = (): Effect.Effect<HTMLIFrameElement, never, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.sync(() => {
      const frame = document.createElement("iframe");
      frame.style.cssText = `position:fixed;left:0;top:0;border:0;width:${VIEW_SIZE}px;height:${VIEW_SIZE}px`;
      document.body.append(frame);
      return frame;
    }),
    (frame) =>
      Effect.sync(() => {
        frame.remove();
      }),
  );

const loaded = (frame: HTMLIFrameElement): Effect.Effect<Event> =>
  Effect.callback((resume) => {
    frame.addEventListener(
      "load",
      (event) => {
        resume(Effect.succeed(event));
      },
      { once: true },
    );
  });

/** @hime5 utsushimi.compare.test.state */
interface State {
  readonly ready: boolean;
  readonly failed: Option.Option<string>;
}

/** @hime5 utsushimi.compare.test.harness */
const Harness = Schema.Struct({
  __ready: Schema.optional(Schema.Boolean),
  __failed: Schema.optional(Schema.String),
});

/** @hime5 utsushimi.compare.test.not-ready */
const NOT_READY: State = { ready: false, failed: Option.none() };

const stateOf = (view: Window): State =>
  Option.match(Schema.decodeUnknownOption(Harness)(view), {
    onNone: () => NOT_READY,
    onSome: ({ __ready: ready, __failed: failed }) => ({
      ready: ready === true,
      failed: Option.fromNullishOr(failed),
    }),
  });

/** @hime5 utsushimi.compare.test.poll-ms */
const POLL_MS = 25;

/** @hime5 utsushimi.compare.test.poll */
const POLL = Duration.millis(POLL_MS);

const waitReady = (view: Window, url: string): Effect.Effect<void, CaptureError> =>
  Effect.suspend(() => {
    const state = stateOf(view);
    if (Option.isSome(state.failed)) {
      return Effect.fail(CaptureError.make({ url, reason: state.failed.value }));
    }
    if (state.ready) {
      return Effect.void;
    }
    return POLL.pipe(Effect.sleep, Effect.andThen(waitReady(view, url)));
  });

/** @hime5 utsushimi.compare.test.timeout-seconds */
const TIMEOUT_SECONDS = 60;

/** @hime5 utsushimi.compare.test.timeout */
const TIMEOUT = Duration.seconds(TIMEOUT_SECONDS);

const nextFrame = (view: Window): Effect.Effect<number> =>
  Effect.callback((resume) => {
    view.requestAnimationFrame((time) => {
      resume(Effect.succeed(time));
    });
  });

/** @hime5 utsushimi.compare.test.settle-frames */
const SETTLE_FRAMES = 2;

const settle = (view: Window): Effect.Effect<number> =>
  Effect.repeat(nextFrame(view), { times: SETTLE_FRAMES });

const openPage = Effect.fn("openPage")(function* openPage(url: string) {
  const frame = yield* mount();
  const done = loaded(frame);
  frame.src = url;
  yield* done;
  const view = yield* Effect.fromNullishOr(frame.contentWindow);
  yield* pipe(waitReady(view, url), Effect.timeout(TIMEOUT));
  yield* settle(view);
  return view;
});

/** @hime5 utsushimi.compare.test.canvas */
const CANVAS = "#view";

/** @hime5 utsushimi.compare.test.origin */
const ORIGIN = 0;

const copyOf = (canvas: HTMLCanvasElement): Option.Option<Frame> => {
  const copy = document.createElement("canvas");
  copy.width = canvas.width;
  copy.height = canvas.height;
  return pipe(
    Option.fromNullishOr(copy.getContext("2d", { willReadFrequently: true })),
    Option.map((context) => {
      context.drawImage(canvas, ORIGIN, ORIGIN);
      return context.getImageData(ORIGIN, ORIGIN, copy.width, copy.height);
    }),
  );
};

const readCanvas = (view: Window, url: string): Effect.Effect<Frame, CaptureError> =>
  pipe(
    Option.fromNullishOr(view.document.querySelector<HTMLCanvasElement>(CANVAS)),
    Option.flatMap(copyOf),
    Effect.fromOption,
    Effect.mapError(() => CaptureError.make({ url, reason: `no readable ${CANVAS} canvas` })),
  );

const captureIn = Effect.fn("captureIn")(function* captureIn(url: string) {
  const view = yield* openPage(url);
  return yield* readCanvas(view, url);
});

const captureFrame = (
  url: string,
): Effect.Effect<Frame, CaptureError | Cause.NoSuchElementError | Cause.TimeoutError> =>
  Effect.scoped(captureIn(url));

/** @hime5 utsushimi.compare.test.frame-pair */
interface FramePair {
  readonly left: Frame;
  readonly right: Frame;
}

/** @hime5 utsushimi.compare.test.difference */
interface Difference {
  readonly covered: number;
  readonly mismatched: number;
  readonly ratio: number;
  readonly maxDelta: number;
}

/** @hime5 utsushimi.compare.test.tally */
interface Tally {
  readonly covered: number;
  readonly mismatched: number;
  readonly maxDelta: number;
}

/** @hime5 utsushimi.compare.test.none */
const NONE = 0;

/** @hime5 utsushimi.compare.test.empty */
const EMPTY: Tally = { covered: NONE, mismatched: NONE, maxDelta: NONE };

/** @hime5 utsushimi.compare.test.channels */
const CHANNELS = 4;

/** @hime5 utsushimi.compare.test.alpha */
const ALPHA = 3;

const painted = (data: Uint8ClampedArray, offset: number): boolean =>
  (data[offset + ALPHA] ?? NONE) > NONE;

/** @hime5 utsushimi.compare.test.step */
const STEP = 1;

const deltaAt = ({ left, right }: FramePair, offset: number): number => {
  let delta = NONE;
  for (let channel = NONE; channel < CHANNELS; channel += STEP) {
    const gap = Math.abs(
      (left.data[offset + channel] ?? NONE) - (right.data[offset + channel] ?? NONE),
    );
    delta = Math.max(delta, gap);
  }
  return delta;
};

/** @hime5 utsushimi.compare.test.pixel-tolerance */
const PIXEL_TOLERANCE = 12;

const tallyAt = (pair: FramePair, tally: Tally, offset: number): Tally => {
  if (!painted(pair.left.data, offset) && !painted(pair.right.data, offset)) {
    return tally;
  }
  const delta = deltaAt(pair, offset);
  return {
    covered: tally.covered + STEP,
    mismatched: tally.mismatched + Number(delta > PIXEL_TOLERANCE),
    maxDelta: Math.max(tally.maxDelta, delta),
  };
};

const ratioOf = (mismatched: number, covered: number): number => {
  if (covered === NONE) {
    return NONE;
  }
  return mismatched / covered;
};

const compareFrames = (pair: FramePair): Difference => {
  const total = Math.min(pair.left.data.length, pair.right.data.length);
  let tally = EMPTY;
  for (let offset = NONE; offset < total; offset += CHANNELS) {
    tally = tallyAt(pair, tally, offset);
  }
  return { ...tally, ratio: ratioOf(tally.mismatched, tally.covered) };
};

/** @hime5 utsushimi.compare.test.common */
const COMMON = "ui=0&bg=transparent";

const portUrl = ({ model, pose }: Target): string =>
  `/src/compare-upstream/port.test.html?model=${model}&${COMMON}&assets=/upstream/&${pose.query}`;

const upstreamUrl = ({ model, pose }: Target): string =>
  `/upstream/index.html?model=${model}&${COMMON}&${pose.query}`;

/** @hime5 utsushimi.compare.test.targets */
const TARGETS: readonly Target[] = pipe(
  MODEL_NAMES,
  Arr.flatMap((model) =>
    pipe(
      POSES,
      Arr.map((pose) => ({ model, pose })),
    ),
  ),
);

/** @hime5 utsushimi.compare.test.noise-record */
const NoiseRecord = Schema.Struct({ ratio: Schema.Finite, maxDelta: Schema.Finite });

type Noise = typeof NoiseRecord.Type;

/** @hime5 utsushimi.compare.test.recorded */
const RECORDED: Readonly<Record<string, Noise | undefined>> = noise;

const noiseKey = ({ model, pose }: Target): string => `${model}/${pose.id}`;

/** @hime5 utsushimi.compare.test.no-noise */
const NO_NOISE: Noise = { ratio: 0, maxDelta: 0 };

const recordedNoise = (target: Target): Noise =>
  pipe(
    RECORDED,
    Rec.get(noiseKey(target)),
    Option.flatMap(Option.fromNullishOr),
    Option.getOrElse(() => NO_NOISE),
  );

/** @hime5 utsushimi.compare.test.safety-factor */
const SAFETY_FACTOR = 2;

/** @hime5 utsushimi.compare.test.floor-ratio */
const FLOOR_RATIO = 0.0005;

const allowedRatio = (target: Target): number =>
  Math.max(recordedNoise(target).ratio * SAFETY_FACTOR, FLOOR_RATIO);

/** @hime5 utsushimi.compare.test.timeout-ms */
const TIMEOUT_MS = 120_000;

/** @hime5 utsushimi.compare.test.nothing */
const NOTHING = 0;

describe("the port against upstream", () => {
  it.live.each(TARGETS)(
    "draws $model $pose.id like upstream",
    (target) =>
      Effect.gen(function* compare() {
        const left = yield* captureFrame(upstreamUrl(target));
        const right = yield* captureFrame(portUrl(target));

        expect(right.width).toBe(left.width);
        expect(right.height).toBe(left.height);

        const difference = compareFrames({ left, right });

        expect(difference.covered).toBeGreaterThan(NOTHING);
        expect(difference.ratio).toBeLessThanOrEqual(allowedRatio(target));
      }),
    TIMEOUT_MS,
  );
});
