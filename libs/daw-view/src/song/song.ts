import { Number as Num } from "effect";

/** @hime5 daw-view.song.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 daw-view.song.beats-per-bar */
const BEATS_PER_BAR = 4;

/** @hime5 daw-view.song.pair */
const PAIR = 2;

/** @hime5 daw-view.song.no-offset */
const NO_OFFSET = 0;

/** @hime5 daw-view.song.full */
const FULL = 1;

/** @hime5 daw-view.song.steps-per-bar */
export const STEPS_PER_BAR = 16;

/** @hime5 daw-view.song.steps-per-beat */
export const STEPS_PER_BEAT = 4;

/** @hime5 daw-view.song.song.section */
export interface Section {
  readonly name: string;
  readonly from: number;
  readonly to: number;
}

/** @hime5 daw-view.song.song.mark */
export interface Mark {
  readonly bar: number;
  readonly label: string;
}

/** @hime5 daw-view.song.song.tone */
export type Tone = "full" | "faint" | "ink";

/** @hime5 daw-view.song.song.track-style */
export interface TrackStyle {
  readonly name: string;
  readonly hue: number;
  readonly tone: Tone;
}

/** @hime5 daw-view.song.song.glide-point */
export interface GlidePoint {
  readonly at: number;
  readonly semitones: number;
}

/** @hime5 daw-view.song.song.placement */
export interface Placement {
  readonly track: string;
  readonly sample: string;
  readonly start: number;
  readonly duration: number;
  readonly gain: number;
  readonly offset: number;
  readonly reversed: boolean;
}

/** @hime5 daw-view.song.song.hit */
export interface Hit extends Placement {
  readonly kind: "hit";
}

/** @hime5 daw-view.song.song.note */
export interface Note extends Placement {
  readonly kind: "note";
  readonly pitch: number;
  readonly glide: readonly GlidePoint[];
}

/** @hime5 daw-view.song.song.note-event */
export type NoteEvent = Hit | Note;

/** @hime5 daw-view.song.song.scale */
export type Scale = "linear" | "log";

/** @hime5 daw-view.song.song.automation */
export interface Automation {
  readonly name: string;
  readonly values: readonly number[];
  readonly low: number;
  readonly high: number;
  readonly scale: Scale;
  readonly unit: "Hz" | "level";
  readonly shade: boolean;
}

/** @hime5 daw-view.song.song.take */
export interface Take {
  readonly events: readonly NoteEvent[];
  readonly automation: readonly Automation[];
  readonly roots: readonly number[];
}

/** @hime5 daw-view.song.song.timing */
export interface Timing {
  readonly tempo: number;
  readonly swing: number;
  readonly bars: number;
  readonly tail: number;
}

/** @hime5 daw-view.song.song.structure */
export interface Structure extends Timing {
  readonly sections: readonly Section[];
  readonly marks: readonly Mark[];
  readonly tracks: readonly TrackStyle[];
}

/** @hime5 daw-view.song.song.step */
export interface Step {
  readonly bar: number;
  readonly step: number;
}

export const barSeconds = (timing: Timing): number =>
  (SECONDS_PER_MINUTE * BEATS_PER_BAR) / timing.tempo;

export const songSeconds = (timing: Timing): number =>
  timing.bars * barSeconds(timing) + timing.tail;

export const totalBars = (timing: Timing): number => songSeconds(timing) / barSeconds(timing);

const swung = (timing: Timing, step: number): number => {
  if (step % PAIR === NO_OFFSET) {
    return NO_OFFSET;
  }
  return timing.swing * PAIR;
};

export const stepBars =
  (timing: Timing) =>
  ({ bar, step }: Step): number =>
    bar + (Math.floor(step / PAIR) * PAIR + swung(timing, step)) / STEPS_PER_BAR;

/** @hime5 daw-view.song.empty-take */
export const EMPTY_TAKE: Take = { events: [], automation: [], roots: [] };

const linear = ({ low, high }: Automation, value: number): number => (value - low) / (high - low);

const logarithmic = ({ low, high }: Automation, value: number): number =>
  Math.log(Math.max(value, low) / low) / Math.log(high / low);

export const normalized =
  (automation: Automation) =>
  (value: number): number => {
    if (automation.scale === "log") {
      return Num.clamp(logarithmic(automation, value), { minimum: NO_OFFSET, maximum: FULL });
    }
    return Num.clamp(linear(automation, value), { minimum: NO_OFFSET, maximum: FULL });
  };
