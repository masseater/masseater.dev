import { Duration, Effect, Option, Record as Rec, Schedule, pipe } from "effect";

import { VOWEL_KANA } from "#/control-panel/labels.ts";
import type { PanelParts, PanelView } from "#/control-panel/parts.ts";
import { Num } from "#/num.ts";
import { VOWELS } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.mic.meter */
const METER = { every: 80, gain: 1.8, percent: 100, talkLow: 0.02, talkHigh: 0.22, talkOn: 0.3 };

/** @hime5 utsushimi.mic.every */
const EVERY = Schedule.spaced(Duration.millis(METER.every));

/** @hime5 utsushimi.mic.none */
const NONE = 0;

/** @hime5 utsushimi.mic.full */
const FULL = 1;

const topVowel = (weights: Readonly<Record<Vowel, number>>): Option.Option<Vowel> => {
  let top = Option.none<Vowel>();
  let best = NONE;
  for (const vowel of VOWELS) {
    if (weights[vowel] > best) {
      best = weights[vowel];
      top = Option.some(vowel);
    }
  }
  return top;
};

const widthOf = (parts: PanelParts): string =>
  pipe(
    parts.senses.reading,
    Option.filter(() => parts.senses.micOn),
    Option.match({
      onNone: () => "0",
      onSome: (read) =>
        `${Math.round(METER.percent * Num.clamp(Math.sqrt(read.volume) * METER.gain, NONE, FULL))}%`,
    }),
  );

const vowelOf = (parts: PanelParts): string =>
  pipe(
    parts.senses.reading,
    Option.filter(() => parts.senses.micOn),
    Option.filter((read) => Num.sstep(METER.talkLow, METER.talkHigh, read.volume) > METER.talkOn),
    Option.flatMap((read) => topVowel(read.weights)),
    Option.flatMap((top) => Rec.get(VOWEL_KANA, top)),
    Option.getOrElse(() => ""),
  );

const meter = (parts: PanelParts, root: ParentNode): Effect.Effect<void> => {
  const bar = Dom.find(root, "#micmeter i", HTMLElement);
  const vowel = Dom.find(root, "#micvowel", HTMLElement);
  return Effect.sync(() => {
    const width = widthOf(parts);
    if (bar.style.width !== width) {
      bar.style.width = width;
    }
    const text = vowelOf(parts);
    if (vowel.textContent !== text) {
      vowel.textContent = text;
    }
  });
};

const start = (parts: PanelParts, view: PanelView): Effect.Effect<boolean> =>
  pipe(
    parts.senses.startMic,
    Effect.map(
      Option.match({
        onNone: () => true,
        onSome: (reason) => {
          view.status(`マイクを開始できませんでした: ${reason}`);
          Dom.find(view.root, "#mic", HTMLInputElement).checked = false;
          return false;
        },
      }),
    ),
  );

const wire =
  (parts: PanelParts) =>
  (view: PanelView): void => {
    const box = Dom.find(view.root, "#mic", HTMLInputElement);
    box.addEventListener("change", () => {
      if (box.checked) {
        Effect.runFork(start(parts, view));
        return;
      }
      parts.senses.stopMic();
    });
    meter(parts, view.root).pipe(Effect.repeat(EVERY), Effect.runFork);
  };

/** @hime5 utsushimi.mic.gesture */
const gesture: Effect.Effect<string> = Effect.callback<string>((resume) => {
  const go = (event: Event): void => {
    globalThis.removeEventListener("pointerdown", go);
    globalThis.removeEventListener("keydown", go);
    resume(Effect.succeed(event.type));
  };
  globalThis.addEventListener("pointerdown", go);
  globalThis.addEventListener("keydown", go);
});

const startOnGesture =
  (parts: PanelParts) =>
  (view: PanelView): Effect.Effect<boolean> =>
    pipe(
      gesture,
      Effect.andThen(
        Effect.sync(() => {
          Dom.find(view.root, "#mic", HTMLInputElement).checked = true;
        }),
      ),
      Effect.andThen(start(parts, view)),
    );

/** @hime5 utsushimi.mic.mic */
export const Mic = { wire, start, startOnGesture };
