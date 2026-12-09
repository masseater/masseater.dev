import { Duration, Effect, Option, Schema, pipe } from "effect";
import type { Cause, Scope } from "effect";

import { CaptureError } from "#/compare-upstream/capture-error.test.support.ts";
import type { Frame } from "#/compare-upstream/diff.test.support.ts";
import { VIEW_SIZE } from "#/compare-upstream/view-size.ts";

/** @hime5 utsushimi.capture.test.support.harness */
const Harness = Schema.Struct({
  __ready: Schema.optional(Schema.Boolean),
  __failed: Schema.optional(Schema.String),
});

/** @hime5 utsushimi.capture.test.support.state */
interface State {
  readonly ready: boolean;
  readonly failed: Option.Option<string>;
}

/** @hime5 utsushimi.capture.test.support.settle-frames */
const SETTLE_FRAMES = 2;

/** @hime5 utsushimi.capture.test.support.poll-ms */
const POLL_MS = 25;

/** @hime5 utsushimi.capture.test.support.timeout-seconds */
const TIMEOUT_SECONDS = 60;

/** @hime5 utsushimi.capture.test.support.poll */
const POLL = Duration.millis(POLL_MS);

/** @hime5 utsushimi.capture.test.support.timeout */
const TIMEOUT = Duration.seconds(TIMEOUT_SECONDS);

/** @hime5 utsushimi.capture.test.support.origin */
const ORIGIN = 0;

/** @hime5 utsushimi.capture.test.support.canvas */
const CANVAS = "#view";

/** @hime5 utsushimi.capture.test.support.not-ready */
const NOT_READY: State = { ready: false, failed: Option.none() };

const stateOf = (view: Window): State =>
  Option.match(Schema.decodeUnknownOption(Harness)(view), {
    onNone: () => NOT_READY,
    onSome: ({ __ready: ready, __failed: failed }) => ({
      ready: ready === true,
      failed: Option.fromNullishOr(failed),
    }),
  });

const nextFrame = (view: Window): Effect.Effect<number> =>
  Effect.callback((resume) => {
    view.requestAnimationFrame((time) => {
      resume(Effect.succeed(time));
    });
  });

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

const settle = (view: Window): Effect.Effect<number> =>
  Effect.repeat(nextFrame(view), { times: SETTLE_FRAMES });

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

export const openPage = Effect.fn("openPage")(function* openPage(url: string) {
  const frame = yield* mount();
  const done = loaded(frame);
  frame.src = url;
  yield* done;
  const view = yield* Effect.fromNullishOr(frame.contentWindow);
  yield* pipe(waitReady(view, url), Effect.timeout(TIMEOUT));
  yield* settle(view);
  return view;
});

const captureIn = Effect.fn("captureIn")(function* captureIn(url: string) {
  const view = yield* openPage(url);
  return yield* readCanvas(view, url);
});

export const captureFrame = (
  url: string,
): Effect.Effect<Frame, CaptureError | Cause.NoSuchElementError | Cause.TimeoutError> =>
  Effect.scoped(captureIn(url));
