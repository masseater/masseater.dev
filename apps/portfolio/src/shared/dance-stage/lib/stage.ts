import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { constVoid } from "effect/Function";

import { SCREEN } from "#/shared/dance-effect/index.ts";
import type { DanceEffect } from "#/shared/dance-effect/index.ts";
import { loadGpuEffect } from "#/shared/dance-stage/model/effects.ts";
import type { DanceTrack } from "#/shared/dance-stage/model/track.ts";

import type { Fn } from "./fn.ts";
import type { Size } from "./gl.ts";
import { drawGlyphs } from "./glyphs.ts";
import type { Glyphs } from "./glyphs.ts";
import { createGpuRenderer } from "./gpu.ts";
import {
  BANDS,
  createRenderer,
  emptyBands,
  emptyPose,
  POSE_FIELDS,
  POSE_POINTS,
} from "./renderer.ts";
import type { Frame, Renderer } from "./renderer.ts";

/** @hime5 portfolio.stage.dance-src */
const DANCE_SRC = "/seikin-techniques/dance.mp4";

/** @hime5 portfolio.stage.history-src */
const HISTORY_SRC = "/seikin-techniques/history.jpg";

/** @hime5 portfolio.stage.history-uses */
const HISTORY_USES = /\b(?:history|historyTile|pastRgb|pastMatte)\b/u;

/** @hime5 portfolio.stage.horizontal */
const HORIZONTAL = 0;

/** @hime5 portfolio.stage.vertical */
const VERTICAL = 1;

/** @hime5 portfolio.stage.depth */
const DEPTH = 2;

/** @hime5 portfolio.stage.visibility */
const VISIBILITY = 3;

/** @hime5 portfolio.stage.fields */
const FIELDS = [HORIZONTAL, VERTICAL, DEPTH, VISIBILITY];

/** @hime5 portfolio.stage.missing */
const MISSING = 0;

/** @hime5 portfolio.stage.first-frame */
const FIRST_FRAME = 0;

/** @hime5 portfolio.stage.last-offset */
const LAST_OFFSET = 1;

/** @hime5 portfolio.stage.level */
const LEVEL = 0;

/** @hime5 portfolio.stage.first-band */
const FIRST_BAND = 1;

/** @hime5 portfolio.stage.no-beat */
const NO_BEAT = 1000;

/** @hime5 portfolio.stage.offscreen-scale */
const OFFSCREEN_SCALE = 2;

/** @hime5 portfolio.stage.offscreen */
const OFFSCREEN: Size = [SCREEN.width / OFFSCREEN_SCALE, SCREEN.height / OFFSCREEN_SCALE];

/** @hime5 portfolio.stage.screen-size */
const SCREEN_SIZE: Size = [SCREEN.width, SCREEN.height];

type Point = DanceTrack["frames"][number][number];

const valuesOf: Fn<Point, readonly number[]> = (point) =>
  pipe(
    FIELDS,
    Arr.map((field) =>
      pipe(
        Arr.get(point, field),
        Option.getOrElse(() => MISSING),
      ),
    ),
  );

const poseAt: Fn<Readonly<{ track: DanceTrack; frame: number }>, Float32Array> = ({
  track,
  frame,
}) => {
  const values = emptyPose();
  const points = pipe(
    Arr.get(track.frames, frame),
    Option.getOrElse((): DanceTrack["frames"][number] => []),
    Arr.take(POSE_POINTS),
  );
  for (const [index, point] of points.entries()) {
    values.set(valuesOf(point), index * POSE_FIELDS);
  }
  return values;
};

const audioAt: Fn<
  Readonly<{ track: DanceTrack; frame: number }>,
  Readonly<{ level: number; bands: Float32Array }>
> = ({ track, frame }) => {
  const row = pipe(
    Arr.get(track.audio, frame),
    Option.getOrElse((): readonly number[] => []),
  );
  const bands = emptyBands();
  bands.set(pipe(row, Arr.drop(FIRST_BAND), Arr.take(BANDS)));
  return {
    level: pipe(
      Arr.get(row, LEVEL),
      Option.getOrElse(() => MISSING),
    ),
    bands,
  };
};

const beatAt: Fn<
  Readonly<{ track: DanceTrack; time: number }>,
  Readonly<{ beat: number; beatCount: number }>
> = ({ track, time }) => {
  const passed = pipe(
    track.beats,
    Arr.filter((beat) => beat <= time),
  );
  return {
    beat: pipe(
      Arr.last(passed),
      Option.map((last) => time - last),
      Option.getOrElse(() => NO_BEAT),
    ),
    beatCount: passed.length,
  };
};

const frameOf: Fn<Readonly<{ video: HTMLVideoElement; track: DanceTrack }>, Frame> = ({
  video,
  track,
}) => {
  const time = video.currentTime;
  const last = Math.max(track.frames.length - LAST_OFFSET, FIRST_FRAME);
  const frame = Math.min(Math.floor(time * track.fps), last);
  return {
    time,
    frame,
    pose: poseAt({ track, frame }),
    ...audioAt({ track, frame }),
    ...beatAt({ track, time }),
  };
};

const createVideo = (): HTMLVideoElement => {
  const video = document.createElement("video");
  video.src = DANCE_SRC;
  video.muted = true;
  video.loop = true;
  video.playsInline = true;
  return video;
};

const taggedError = Schema.TaggedError;

class VideoBlocked extends taggedError<VideoBlocked, { readonly brand: unique symbol }>()(
  "VideoBlocked",
  { message: Schema.String },
) {}

const play: Fn<HTMLVideoElement, Effect.Effect<void>> = (video) =>
  Effect.tryPromise({
    try: () => video.play(),
    catch: (cause) => VideoBlocked.make({ message: String(cause) }),
  }).pipe(
    Effect.matchEffect({
      onFailure: (error) => Effect.logWarning("セイキンダンスの動画を再生できない", error),
      onSuccess: () => Effect.void,
    }),
  );

const loadHistory: Fn<Readonly<{ renderer: Renderer; effect: DanceEffect }>, void> = ({
  renderer,
  effect,
}) => {
  if (
    pipe(
      effect.passes,
      Arr.some(({ frag }) => HISTORY_USES.test(frag)),
    )
  ) {
    const image = new Image();
    image.addEventListener("load", () => {
      renderer.upload({ asset: "history", source: image });
    });
    image.src = HISTORY_SRC;
  }
};

const loadGlyphs: Fn<Readonly<{ renderer: Renderer; effect: DanceEffect }>, void> = ({
  renderer,
  effect,
}) => {
  if (Arr.isReadonlyArrayNonEmpty(effect.texts)) {
    const apply: Fn<Glyphs, void> = ({ canvas, widths }) => {
      renderer.upload({ asset: "glyphs", source: canvas });
      renderer.setTextWidths(widths);
    };
    const glyphs = Effect.promise(() => document.fonts.ready).pipe(
      Effect.map(() => drawGlyphs(effect.texts)),
    );
    const applied = glyphs.pipe(Effect.map(Option.map(apply)));
    Effect.runFork(applied);
  }
};

const rendererFor: Fn<
  Readonly<{ canvas: HTMLCanvasElement; slug: string; effect: DanceEffect }>,
  Effect.Effect<Renderer>
> = ({ canvas, slug, effect }) => {
  const fallback = Effect.sync(() => createRenderer({ canvas, passes: effect.passes }));
  if (!("gpu" in navigator)) {
    return fallback;
  }
  return loadGpuEffect(slug).pipe(
    Effect.flatMap(Effect.fromOption),
    Effect.flatMap((gpu) =>
      createGpuRenderer({
        canvas,
        passes: effect.passes,
        gpu,
        offscreen: OFFSCREEN,
        screen: SCREEN_SIZE,
      }),
    ),
    Effect.matchEffect({ onFailure: () => fallback, onSuccess: Effect.succeed }),
  );
};

const run: Fn<
  Readonly<{
    renderer: Renderer;
    effect: DanceEffect;
    track: DanceTrack;
    video: HTMLVideoElement;
    stage: HTMLElement;
  }>,
  () => void
> = ({ renderer, effect, track, video, stage }) => {
  const loop = { request: FIRST_FRAME };
  loadHistory({ renderer, effect });
  loadGlyphs({ renderer, effect });
  const render = (): void => {
    loop.request = requestAnimationFrame(render);
    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      renderer.draw({ video, frame: frameOf({ video, track }) });
    }
  };
  const pause = (): void => {
    cancelAnimationFrame(loop.request);
    video.pause();
  };
  const resume = (): void => {
    pause();
    Effect.runFork(play(video));
    loop.request = requestAnimationFrame(render);
  };
  const follow: Fn<Event, void> = (event) => {
    if (event instanceof ContentVisibilityAutoStateChangeEvent && event.skipped) {
      pause();
      return;
    }
    resume();
  };
  stage.addEventListener("contentvisibilityautostatechange", follow);
  resume();
  return () => {
    stage.removeEventListener("contentvisibilityautostatechange", follow);
    cancelAnimationFrame(loop.request);
    renderer.dispose();
  };
};

export const startStage: Fn<
  Readonly<{
    stage: HTMLElement;
    canvas: HTMLCanvasElement;
    slug: string;
    effect: DanceEffect;
    track: DanceTrack;
  }>,
  () => void
> = ({ stage, canvas, slug, effect, track }) => {
  const video = createVideo();
  const state = { stop: constVoid, stopped: false };
  const attach: Fn<Renderer, void> = (renderer) => {
    if (state.stopped) {
      renderer.dispose();
    } else {
      state.stop = run({ renderer, effect, track, video, stage });
    }
  };
  Effect.runFork(rendererFor({ canvas, slug, effect }).pipe(Effect.map(attach)));
  return () => {
    state.stopped = true;
    state.stop();
    video.pause();
    video.removeAttribute("src");
  };
};
