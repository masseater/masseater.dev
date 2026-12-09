import { Effect, Exit, Option, Scope, pipe } from "effect";

import { ONE } from "#/consts.ts";
import type { CameraStart, SenseControls } from "#/control-panel/index.ts";
import { openFaceTracker } from "#/drive-avatar/index.ts";
import type { Director, FaceReading, LipReading } from "#/drive-avatar/index.ts";
import { openMicrophone } from "#/sync-lips/index.ts";
import type { LipControls, Microphone } from "#/sync-lips/index.ts";
import type { Vowel } from "#/vowels.ts";

/** @hime5 utsushimi.senses.frame-rate */
const FRAME_RATE = 60;

/** @hime5 utsushimi.senses.frame */
const FRAME = ONE / FRAME_RATE;

/** @hime5 utsushimi.senses.tracker */
const TRACKER = { wasm: "mediapipe-wasm", model: "face_landmarker.task" };

/** @hime5 utsushimi.senses.camera-state */
type CameraState = "off" | "starting" | "ready";

/** @hime5 utsushimi.senses.hearing */
interface Hearing {
  readonly microphone: Microphone;
  readonly scope: Scope.Closeable;
}

const scoped = <Value, Failure>(
  open: Effect.Effect<Value, Failure, Scope.Scope>,
): Effect.Effect<readonly [Value, Scope.Closeable], Failure> =>
  Effect.flatMap(Scope.make(), (scope) =>
    pipe(
      open,
      Scope.provide(scope),
      Effect.map((value) => [value, scope] as const),
    ),
  );

export class Senses implements SenseControls {
  readonly #director: Director;
  readonly #lip: LipControls;
  readonly #assets: string;
  #hearing = Option.none<Hearing>();
  #reading = Option.none<LipReading>();
  #face = Option.none<(time: number) => Option.Option<FaceReading>>();
  #camera: CameraState = "off";
  #dt = FRAME;

  public constructor(
    director: Director,
    parts: { readonly lip: LipControls; readonly assets: string },
  ) {
    this.#director = director;
    this.#lip = parts.lip;
    this.#assets = parts.assets;
  }

  public get micOn(): boolean {
    return Option.isSome(this.#hearing);
  }

  public get reading(): Option.Option<LipReading> {
    return this.#reading;
  }

  public readonly tick = (dt: number): void => {
    this.#dt = dt;
  };

  public readonly startMic: Effect.Effect<Option.Option<string>> = Effect.suspend(() =>
    pipe(
      scoped(openMicrophone(this.#lip)),
      Effect.match({
        onFailure: (error) => Option.some(error.reason),
        onSuccess: ([microphone, scope]) => {
          this.#hearing = Option.some({ microphone, scope });
          this.#attach();
          return Option.none<string>();
        },
      }),
    ),
  );

  public readonly stopMic = (): void => {
    for (const hearing of Option.toArray(this.#hearing)) {
      Effect.runFork(Scope.close(hearing.scope, Exit.void));
    }
    this.#hearing = Option.none();
    this.#reading = Option.none();
    this.#attach();
    this.#director.inputs.rest();
  };

  public readonly calibrate = (vowel: Vowel, millis: number): Effect.Effect<boolean> =>
    Option.match(this.#hearing, {
      onNone: () => Effect.succeed(false),
      onSome: (hearing) => Effect.map(hearing.microphone.calibrate(vowel, millis), Option.isSome),
    });

  public get cameraReady(): boolean {
    return this.#camera === "ready";
  }

  public readonly startCamera = (video: HTMLVideoElement): Effect.Effect<CameraStart> => {
    if (this.#camera === "ready") {
      return Effect.succeed<CameraStart>({ state: "ready" });
    }
    if (this.#camera === "starting") {
      return Effect.succeed<CameraStart>({ state: "busy" });
    }
    this.#camera = "starting";
    return this.#openCamera(video);
  };

  readonly #openCamera = (video: HTMLVideoElement): Effect.Effect<CameraStart> =>
    pipe(
      scoped(
        openFaceTracker({
          wasm: `${this.#assets}${TRACKER.wasm}`,
          model: `${this.#assets}${TRACKER.model}`,
          video,
        }),
      ),
      Effect.match({
        onFailure: (error): CameraStart => {
          this.#camera = "off";
          return { state: "failed", reason: error.reason };
        },
        onSuccess: ([tracker]): CameraStart => {
          this.#face = Option.some(tracker.read);
          this.#camera = "ready";
          this.#attach();
          return { state: "ready" };
        },
      }),
    );

  readonly #attach = (): void => {
    this.#director.attach({
      lip: pipe(
        this.#hearing,
        Option.map((hearing) => this.#readerOf(hearing.microphone)),
      ),
      face: this.#face,
    });
  };

  readonly #readerOf = (microphone: Microphone) => (): LipReading => {
    const reading = microphone.read(this.#dt);
    this.#reading = Option.some(reading);
    return reading;
  };
}
