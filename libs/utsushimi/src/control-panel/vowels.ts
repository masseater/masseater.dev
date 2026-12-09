import { Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { VOWEL_KANA } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import type { Resets } from "#/control-panel/resets.ts";
import { VOWELS } from "#/vowels.ts";
import type { Vowel } from "#/vowels.ts";

import { Dom } from "./dom.ts";
import { VowelGroups } from "./vowel-group.ts";
import type { VowelGroup } from "./vowel-group.ts";

/** @hime5 utsushimi.control-panel.vowels.vector-style */
const VECTOR_STYLE = 2;

/** @hime5 utsushimi.vowels.place */
interface Place {
  readonly row: HTMLElement;
  readonly box: HTMLElement;
}

const hasVectorStyle = (parts: PanelParts): boolean =>
  pipe(
    Option.fromNullishOr(parts.spec.mouthVector),
    Option.flatMap(Rec.get("style")),
    Option.exists((found) => found === VECTOR_STYLE),
  );

const vowelHead = (holder: HTMLElement): Place => {
  holder.append(Dom.el("h3", { text: "母音の口の大きさ" }));
  holder.append(
    Dom.el("div", {
      className: "hint",
      style: "margin:0 0 6px",
      text: "母音を押すと、その口の形で止まります。下のスライダーで、声を出したときの、いちばん大きく開いた形を決めてください。もう一度押すと、止めるのをやめます。",
    }),
  );
  const row = Dom.el("div", { className: "row", id: "vowelrow" });
  const box = Dom.el("div", { style: "margin-top:6px" });
  holder.append(row, box);
  return { row, box };
};

class VowelPicker {
  readonly #parts: PanelParts;
  readonly #buttons = new Map<Vowel, HTMLButtonElement>();
  readonly #groups = new Map<Vowel, VowelGroup>();
  #editing = Option.none<Vowel>();

  public constructor(parts: PanelParts) {
    this.#parts = parts;
  }

  public get groups(): readonly VowelGroup[] {
    return [...this.#groups.values()];
  }

  public readonly add = (vowel: Vowel, at: Place): void => {
    const button = Dom.el("button", { text: VOWEL_KANA[vowel] });
    button.addEventListener("click", () => {
      this.pick(vowel);
    });
    at.row.append(button);
    this.#buttons.set(vowel, button);
    this.#groups.set(vowel, VowelGroups.make(this.#parts, vowel, at.box));
  };

  public readonly pick = (vowel: Vowel): void => {
    const editing = Option.filter(
      Option.some(vowel),
      (found) => !Option.contains(this.#editing, found),
    );
    this.#editing = editing;
    this.#parts.director.inputs.voicing.hold(editing);
    if (Option.isNone(editing) && !this.#parts.senses.micOn) {
      this.#parts.director.inputs.rest();
    }
    for (const each of VOWELS) {
      this.#mark(each, Option.contains(editing, each));
    }
  };

  readonly #mark = (vowel: Vowel, on: boolean): void => {
    for (const button of Option.toArray(Option.fromNullishOr(this.#buttons.get(vowel)))) {
      button.classList.toggle("on", on);
    }
    for (const group of Option.toArray(Option.fromNullishOr(this.#groups.get(vowel)))) {
      group.element.style.display = Branch.pick(on, "", "none");
    }
  };
}

const pickerOf = (parts: PanelParts, place: Place): VowelPicker => {
  const picker = new VowelPicker(parts);
  for (const vowel of VOWELS) {
    picker.add(vowel, place);
  }
  return picker;
};

const wire =
  (parts: PanelParts) =>
  (at: { readonly root: ParentNode; readonly resets: Resets }): void => {
    const holder = Dom.find(at.root, "#vowels", HTMLElement);
    if (!hasVectorStyle(parts)) {
      holder.style.display = "none";
      return;
    }
    const picker = pickerOf(parts, vowelHead(holder));
    at.resets.add(() => {
      for (const group of picker.groups) {
        group.reset();
      }
    });
    for (const vowel of Option.toArray(parts.query.vowel)) {
      picker.pick(vowel);
    }
  };

/** @hime5 utsushimi.control-panel.vowels.vowels */
export const Vowels = { wire };
