import { Array as Arr, Duration, Effect, Record as Rec, pipe } from "effect";

import { LipSaved } from "#/features/sync-lips/index.ts";
import { Branch } from "#/shared/lib/branch.ts";
import { ONE, ZERO } from "#/shared/lib/consts.ts";
import { VOWELS } from "#/shared/lib/vowels.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";
import { VOWEL_KANA } from "#/widgets/control-panel/model/labels.ts";
import type { PanelParts, PanelView } from "#/widgets/control-panel/model/parts.ts";

import { Dom } from "./dom.ts";
import { Mic } from "./mic.ts";

const LEARN = { lead: 700, listen: 1300, tries: 2 };

export interface LearnView {
  readonly panel: PanelView;
  readonly info: HTMLElement;
}

const showLearned = (parts: PanelParts, info: HTMLElement): void => {
  const learned = pipe(
    VOWELS,
    Arr.filter((vowel) => Rec.has(parts.lip.centers, vowel)),
    Arr.map((vowel) => VOWEL_KANA[vowel]),
    Arr.join(" "),
  );
  info.textContent = `覚えた声: ${learned || "なし（一般的な値 ×「声の高さ」を使っています）"}`;
};

const countOf = (index: number, total: number): string =>
  Branch.pick(total > ONE, `（${index + ONE} / ${total}）`, "");

const learnOne = (
  parts: PanelParts,
  info: HTMLElement,
  at: { readonly vowel: Vowel; readonly count: string },
): Effect.Effect<boolean> =>
  Effect.gen(function* listen() {
    for (let tried = ZERO; tried < LEARN.tries && parts.senses.micOn; tried += ONE) {
      const again = Branch.pick(tried > ZERO, "聞き取れませんでした。もう一度、", "");
      info.textContent = `${again}「${VOWEL_KANA[at.vowel]}ー」と、のばして言ってください…${at.count}`;
      yield* Effect.sleep(Duration.millis(LEARN.lead));
      if (yield* parts.senses.calibrate(at.vowel, LEARN.listen)) {
        LipSaved.save(parts.lip);
        return true;
      }
    }
    return false;
  });

const ensureMic = (parts: PanelParts, panel: PanelView): Effect.Effect<boolean> =>
  Effect.gen(function* open() {
    if (!parts.senses.micOn) {
      Dom.find(panel.root, "#mic", HTMLInputElement).checked = true;
      yield* Mic.start(parts, panel);
    }
    return parts.senses.micOn;
  });

const learnAll = (
  parts: PanelParts,
  view: LearnView,
  list: readonly Vowel[],
): Effect.Effect<void> =>
  Effect.gen(function* steps() {
    const { info } = view;
    if (!(yield* ensureMic(parts, view.panel))) {
      info.textContent = "マイクを使えませんでした。ブラウザの、マイクの許可を確かめてください。";
      return;
    }
    for (const [index, vowel] of list.entries()) {
      if (!(yield* learnOne(parts, info, { vowel, count: countOf(index, list.length) }))) {
        info.textContent = `「${VOWEL_KANA[vowel]}」が聞き取れませんでした。静かな所で、もう一度押してください。`;
        return;
      }
    }
    showLearned(parts, info);
  });

export class Learner {
  readonly #parts: PanelParts;
  readonly #view: LearnView;
  #busy = false;

  public constructor(parts: PanelParts, view: LearnView) {
    this.#parts = parts;
    this.#view = view;
  }

  public readonly show = (): void => {
    showLearned(this.#parts, this.#view.info);
  };

  public readonly run = (list: readonly Vowel[], button: HTMLElement): void => {
    if (this.#busy) {
      return;
    }
    this.#busy = true;
    button.classList.add("on");
    learnAll(this.#parts, this.#view, list).pipe(
      Effect.ensuring(
        Effect.sync(() => {
          this.#busy = false;
          button.classList.remove("on");
        }),
      ),
      Effect.runFork,
    );
  };
}
