import { Duration, Effect } from "effect";

/** @hime5 fumx-studio.breathe.breath-millis */
const BREATH_MILLIS = 1;

/** @hime5 fumx-studio.breathe.breath */
const BREATH = Duration.millis(BREATH_MILLIS);

/** @hime5 fumx-studio.breathe.breathe */
export const breathe = Effect.sleep(BREATH);

/** @hime5 fumx-studio.studio.breathe.stage */
export interface Stage {
  readonly share: number;
  readonly label: string;
}

/** @hime5 fumx-studio.studio.breathe.progressing */
export type Progressing = (share: number, label: string) => void;

export const reached =
  (progress: Progressing) =>
  ({ share, label }: Stage): Effect.Effect<void> =>
    Effect.andThen(
      Effect.sync(() => {
        progress(share, label);
      }),
      breathe,
    );
