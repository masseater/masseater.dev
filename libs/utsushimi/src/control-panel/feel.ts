import { Array as Arr, Record as Rec, pipe } from "effect";

import { TASTE_STEP, USER_LABELS } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import type { Resets } from "#/control-panel/resets.ts";
import { Tunings } from "#/keep-settings/index.ts";
import type { UserKey } from "#/keep-settings/index.ts";
import { USER_TABLE } from "#/rig/index.ts";

import { Dom } from "./dom.ts";
import { KnobBoard } from "./knob-board.ts";
import { Sliders } from "./sliders.ts";
import { Tastes } from "./tastes.ts";

/** @hime5 utsushimi.feel.taste */
type Taste = Readonly<Record<UserKey, number>>;

/** @hime5 utsushimi.feel.presets */
const PRESETS: readonly (readonly [string, Taste])[] = [
  ["おちついた", { sway: 0.5, body: 0.6, puru: 0.6 }],
  ["ふつう", { sway: 1, body: 1, puru: 1 }],
  ["元気", { sway: 1.5, body: 1.4, puru: 1.4 }],
];

/** @hime5 utsushimi.feel.plain */
const PLAIN: Taste = { sway: 1, body: 1, puru: 1 };

/** @hime5 utsushimi.feel.near */
const NEAR = 0.005;

/** @hime5 utsushimi.feel.user-keys */
const USER_KEYS = Rec.keys(USER_TABLE);

class Feel {
  readonly #parts: PanelParts;
  readonly #row: HTMLElement;
  readonly #board: KnobBoard<UserKey>;

  public constructor(parts: PanelParts, root: HTMLElement) {
    this.#parts = parts;
    this.#board = new KnobBoard(parts.tuning.user, this.#changed);
    this.#row = Dom.el("div", { className: "row", id: "presets", style: "margin-bottom:6px" });
    root.append(this.#row);
    for (const [index, [name, taste]] of PRESETS.entries()) {
      this.#preset(index, { name, taste });
    }
    this.#row.append(this.#look());
    const sliders = this.#board.build(
      root,
      pipe(
        USER_KEYS,
        Arr.map(
          (key) =>
            [
              key,
              {
                label: USER_LABELS[key],
                ...USER_TABLE[key],
                step: TASTE_STEP,
                format: Sliders.percent,
              },
            ] as const,
        ),
      ),
    );
    for (const handle of sliders) {
      handle.input.addEventListener("change", parts.director.preview);
    }
  }

  public readonly choose = (taste: Taste): void => {
    this.#board.resetTo(USER_KEYS, (key) => taste[key]);
  };

  public readonly mark = (): void => {
    const { values } = this.#parts.tuning.user;
    for (const [index, [, taste]] of PRESETS.entries()) {
      const near = pipe(
        USER_KEYS,
        Arr.every((key) => Math.abs(values[key] - taste[key]) < NEAR),
      );
      for (const button of Dom.all(this.#row, `button[data-i="${index}"]`, HTMLElement)) {
        button.classList.toggle("on", near);
      }
    }
  };

  readonly #changed = (): void => {
    Tunings.saveUser(this.#parts.keys, {
      user: this.#parts.tuning.user,
      list: this.#parts.physics,
    });
    this.mark();
  };

  readonly #preset = (
    index: number,
    preset: { readonly name: string; readonly taste: Taste },
  ): void => {
    const button = Dom.el("button", { text: preset.name });
    button.dataset["i"] = String(index);
    button.addEventListener("click", () => {
      this.choose(preset.taste);
      this.#parts.director.preview();
    });
    this.#row.append(button);
  };

  readonly #look = (): HTMLElement => {
    const look = Dom.el("button", {
      id: "feelpreview",
      className: "ghost",
      text: "▶ ためしに動かす",
      title: "顔を左右に振って、うなずきます（揺れ方の違いを見るため。動かし方が「マウス」のとき）",
    });
    look.addEventListener("click", this.#parts.director.preview);
    return look;
  };
}

const wire =
  (parts: PanelParts) =>
  (at: { readonly root: ParentNode; readonly resets: Resets }): void => {
    const holder = Dom.find(at.root, "#p_feel", HTMLElement);
    holder.append(Dom.el("h3", { text: "動きの好み" }));
    const feel = new Feel(parts, holder);
    holder.append(
      Dom.el("div", {
        className: "hint",
        text: "100% が、このキャラの初期の動きです。値を変えると、ためしに顔を振って見せます（揺れ方の違いは、動いたときに見えます）。",
      }),
    );
    feel.mark();
    at.resets.add(() => {
      feel.choose(PLAIN);
    });
    Tastes.wire(parts)({ root: holder, resets: at.resets });
  };

/** @hime5 utsushimi.feel.feelings */
export const Feelings = { wire };
