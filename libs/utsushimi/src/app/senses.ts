import { Effect, Option } from "effect";
import type { Scope } from "effect";

import { openFaceTracker } from "#/features/drive-avatar/index.ts";
import type {
  Director,
  FaceReading,
  FaceTracker,
  LipReading,
} from "#/features/drive-avatar/index.ts";
import { openMicrophone } from "#/features/sync-lips/index.ts";
import type { Microphone } from "#/features/sync-lips/index.ts";
import { ONE } from "#/shared/lib/consts.ts";

import type { ViewerQuery } from "./query.ts";

const FRAME_RATE = 60;
const FRAME = ONE / FRAME_RATE;
const TRACKER = { wasm: "mediapipe-wasm", model: "face_landmarker.task" };

export class Senses {
  readonly #director: Director;
  #lip = Option.none<() => LipReading>();
  #face = Option.none<(time: number) => Option.Option<FaceReading>>();
  #dt = FRAME;

  public constructor(director: Director) {
    this.#director = director;
  }

  public readonly tick = (dt: number): void => {
    this.#dt = dt;
  };

  public readonly hear = (microphone: Microphone): void => {
    this.#lip = Option.some(() => microphone.read(this.#dt));
    this.#attach();
  };

  public readonly see = (tracker: FaceTracker): void => {
    this.#face = Option.some(tracker.read);
    this.#attach();
  };

  readonly #attach = (): void => {
    this.#director.attach({ lip: this.#lip, face: this.#face });
  };
}

const gesture: Effect.Effect<string> = Effect.callback<string>((resume) => {
  const go = (event: Event): void => {
    globalThis.removeEventListener("pointerdown", go);
    globalThis.removeEventListener("keydown", go);
    resume(Effect.succeed(event.type));
  };
  globalThis.addEventListener("pointerdown", go);
  globalThis.addEventListener("keydown", go);
});

const listen = (senses: Senses): Effect.Effect<void, never, Scope.Scope> =>
  Effect.gen(function* hearing() {
    yield* gesture;
    const microphone = yield* openMicrophone;
    senses.hear(microphone);
  }).pipe(
    Effect.matchEffect({
      onFailure: (error) => Effect.logWarning("the microphone did not start", error),
      onSuccess: () => Effect.void,
    }),
  );

const watch = (
  senses: Senses,
  parts: { readonly query: ViewerQuery; readonly director: Director },
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.gen(function* seeing() {
    const { assets } = parts.query;
    const tracker = yield* openFaceTracker({
      wasm: `${assets}${TRACKER.wasm}`,
      model: `${assets}${TRACKER.model}`,
    });
    senses.see(tracker);
  }).pipe(
    Effect.matchEffect({
      onFailure: (error) =>
        Effect.andThen(
          Effect.logWarning("the camera did not start", error),
          Effect.sync(() => {
            parts.director.setMode("mouse");
          }),
        ),
      onSuccess: () => Effect.void,
    }),
  );

const wire = (
  senses: Senses,
  parts: { readonly query: ViewerQuery; readonly director: Director },
): Effect.Effect<void, never, Scope.Scope> =>
  Effect.gen(function* wiring() {
    if (parts.query.mic) {
      yield* Effect.forkScoped(listen(senses));
    }
    if (parts.query.mode === "camera") {
      yield* Effect.forkScoped(watch(senses, parts));
    }
    return yield* Effect.never;
  });

export const Wiring = { wire };
