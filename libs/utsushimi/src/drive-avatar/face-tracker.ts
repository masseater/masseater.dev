import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import type { FaceLandmarkerResult } from "@mediapipe/tasks-vision";
import { reasonOf } from "@r_masseater/quinvaro";
import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";
import type { Scope } from "effect";

import { CameraError } from "#/drive-avatar/camera-error.ts";
import type { FaceReading } from "#/drive-avatar/camera.ts";

/** @hime5 utsushimi.face-tracker.face-tracker */
export interface FaceTracker {
  readonly read: (time: number) => Option.Option<FaceReading>;
}

/** @hime5 utsushimi.face-tracker.tracker-files */
export interface TrackerFiles {
  readonly wasm: string;
  readonly model: string;
  readonly video: HTMLVideoElement;
}

/** @hime5 utsushimi.face-tracker.video */
const VIDEO = { width: 640, height: 480 };

/** @hime5 utsushimi.face-tracker.first */
const FIRST = 0;

/** @hime5 utsushimi.face-tracker.never */
const NEVER = -1;

const failure = (cause: unknown): CameraError => CameraError.make({ reason: reasonOf(cause) });

/** @hime5 utsushimi.face-tracker.open-stream */
const openStream = Effect.acquireRelease(
  Effect.tryPromise({
    try: () => navigator.mediaDevices.getUserMedia({ video: VIDEO, audio: false }),
    catch: failure,
  }),
  (stream) =>
    Effect.sync(() => {
      for (const track of stream.getTracks()) {
        track.stop();
      }
    }),
);

const playVideo = (
  stream: MediaStream,
  video: HTMLVideoElement,
): Effect.Effect<HTMLVideoElement, CameraError> =>
  Effect.gen(function* play() {
    video.srcObject = stream;
    yield* Effect.tryPromise({ try: () => video.play(), catch: failure });
    return video;
  });

const openLandmarker = (
  files: TrackerFiles,
): Effect.Effect<FaceLandmarker, CameraError, Scope.Scope> =>
  Effect.acquireRelease(
    Effect.gen(function* create() {
      const fileset = yield* Effect.tryPromise({
        try: () => FilesetResolver.forVisionTasks(files.wasm),
        catch: failure,
      });
      return yield* Effect.tryPromise({
        try: () =>
          FaceLandmarker.createFromOptions(fileset, {
            baseOptions: { modelAssetPath: files.model, delegate: "GPU" },
            runningMode: "VIDEO",
            numFaces: 1,
            outputFaceBlendshapes: true,
            outputFacialTransformationMatrixes: true,
          }),
        catch: failure,
      });
    }),
    (landmarker) =>
      Effect.sync(() => {
        landmarker.close();
      }),
  );

const readingOf = (result: FaceLandmarkerResult): Option.Option<FaceReading> =>
  pipe(
    Option.all({
      shapes: Arr.get(result.faceBlendshapes, FIRST),
      matrix: Arr.get(result.facialTransformationMatrixes, FIRST),
    }),
    Option.map(({ shapes, matrix }) => {
      const scores = pipe(
        shapes.categories,
        Arr.map((category) => [category.categoryName, category.score] as const),
        Rec.fromEntries,
      );
      return { shapes: scores, matrix: matrix.data };
    }),
  );

export const openFaceTracker = Effect.fn("openFaceTracker")(function* openFaceTracker(
  files: TrackerFiles,
) {
  const stream = yield* openStream;
  const video = yield* playVideo(stream, files.video);
  const landmarker = yield* openLandmarker(files);
  let seen = NEVER;
  const tracker: FaceTracker = {
    read: (time) => {
      if (video.currentTime === seen) {
        return Option.none();
      }
      seen = video.currentTime;
      return readingOf(landmarker.detectForVideo(video, time));
    },
  };
  return tracker;
});
