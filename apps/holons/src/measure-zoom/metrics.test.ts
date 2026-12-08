import { describe, expect, test } from "vite-plus/test";

import { measurementOf, quantile, summarize } from "./metrics.ts";
import type { Recording } from "./recording.ts";

/** @hime5 holons.metrics.test.full-width */
const FULL_WIDTH = 2100;

/** @hime5 holons.metrics.test.device-pixel-ratio */
const DEVICE_PIXEL_RATIO = 3;

/** @hime5 holons.metrics.test.notch */
const NOTCH = -120;

/** @hime5 holons.metrics.test.scaled-notch */
const SCALED_NOTCH = -40;

/** @hime5 holons.metrics.test.first-wheel-ms */
const FIRST_WHEEL_MS = 100;

/** @hime5 holons.metrics.test.second-wheel-ms */
const SECOND_WHEEL_MS = 120;

/** @hime5 holons.metrics.test.handler-delay-ms */
const HANDLER_DELAY_MS = 2;

/** @hime5 holons.metrics.test.frame-ms */
const FRAME_MS = 20;

/** @hime5 holons.metrics.test.commit-frame-start-ms */
const COMMIT_FRAME_START_MS = 150;

/** @hime5 holons.metrics.test.commit-frame-ms */
const COMMIT_FRAME_MS = 150;

/** @hime5 holons.metrics.test.commit-ms */
const COMMIT_MS = 265;

/** @hime5 holons.metrics.test.blocking-ms */
const BLOCKING_MS = 100;

/** @hime5 holons.metrics.test.frame-before-ms */
const FRAME_BEFORE_MS = 90;

/** @hime5 holons.metrics.test.frame-after-ms */
const FRAME_AFTER_MS = 320;

/** @hime5 holons.metrics.test.frames */
const FRAMES = [
  FRAME_BEFORE_MS,
  FRAME_BEFORE_MS + FRAME_MS,
  FRAME_BEFORE_MS + FRAME_MS + FRAME_MS,
  COMMIT_FRAME_START_MS,
  COMMIT_FRAME_START_MS + COMMIT_FRAME_MS,
  FRAME_AFTER_MS,
] as const;

/** @hime5 holons.metrics.test.zoom-from-scaled */
const ZOOM_FROM_SCALED = 1.155;

/** @hime5 holons.metrics.test.zoom-from-sent */
const ZOOM_FROM_SENT = 1.54;

/** @hime5 holons.metrics.test.ratio */
const RATIO = 0.75;

/** @hime5 holons.metrics.test.middle */
const MIDDLE = 2;

/** @hime5 holons.metrics.test.half */
const HALF = 0.5;

/** @hime5 holons.metrics.test.median-zoom */
const MEDIAN_ZOOM = 3;

/** @hime5 holons.metrics.test.highest-zoom */
const HIGHEST_ZOOM = 5;

const wheel = (at: number): Recording["inputs"][number] => ({
  type: "wheel",
  target: "map",
  deltaY: SCALED_NOTCH,
  ctrlKey: false,
  firedAt: at,
  handledAt: at + HANDLER_DELAY_MS,
});

/** @hime5 holons.metrics.test.recording */
const recording: Recording = {
  inputs: [wheel(FIRST_WHEEL_MS), wheel(SECOND_WHEEL_MS)],
  frames: FRAMES,
  entries: [
    {
      entryType: "long-animation-frame",
      name: "long-animation-frame",
      startTime: COMMIT_FRAME_START_MS,
      duration: COMMIT_FRAME_MS,
      blockingDuration: BLOCKING_MS,
    },
  ],
  commits: [{ at: COMMIT_MS, viewBox: "0 0 1818 1047" }],
};

/** @hime5 holons.metrics.test.sent-wheel */
const sentWheel = { kind: "wheel", deltaY: NOTCH, ctrlKey: false } as const;

describe("measurementOf", () => {
  test("届いた deltaY が送った分より小さいと、拡大率の比が 1 を下回る", () => {
    expect(
      measurementOf({
        devicePixelRatio: DEVICE_PIXEL_RATIO,
        recording,
        viewBox: "0 0 1818 1047",
        sent: [sentWheel, sentWheel],
        fullWidth: FULL_WIDTH,
      }),
    ).toMatchObject({
      frameIntervalsMs: [FRAME_MS, FRAME_MS, COMMIT_FRAME_MS],
      frameMaxMs: COMMIT_FRAME_MS,
      commitFrameMs: COMMIT_FRAME_MS,
      blockingMs: BLOCKING_MS,
      inputDelayMaxMs: HANDLER_DELAY_MS,
      deltaYSent: NOTCH + NOTCH,
      deltaYReceived: SCALED_NOTCH + SCALED_NOTCH,
      zoom: ZOOM_FROM_SCALED,
      zoomFromReceived: ZOOM_FROM_SCALED,
      zoomExpected: ZOOM_FROM_SENT,
      zoomRatio: RATIO,
    });
  });
});

describe("summarize", () => {
  test("各値を実行ごとの中央値にする", () => {
    const base = measurementOf({
      devicePixelRatio: DEVICE_PIXEL_RATIO,
      recording,
      viewBox: "0 0 2100 1210",
      sent: [],
      fullWidth: FULL_WIDTH,
    });

    expect({
      quantile: quantile({ values: [MIDDLE + MIDDLE, MIDDLE, MIDDLE - MIDDLE], fraction: HALF }),
      zoom: summarize([base, { ...base, zoom: MEDIAN_ZOOM }, { ...base, zoom: HIGHEST_ZOOM }]).zoom,
    }).toStrictEqual({ quantile: MIDDLE, zoom: MEDIAN_ZOOM });
  });
});
