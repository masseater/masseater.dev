import { Array as Arr, Option } from "effect";

import { LIMIT_KEYS } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import type { TuneKey } from "#/keep-settings/index.ts";

import { Dom } from "./dom.ts";
import type { KnobBoard } from "./knob-board.ts";
import { TuneSpecs } from "./tune-specs.ts";

const wireHair = (parts: PanelParts, root: ParentNode): void => {
  const box = Dom.find(root, "#hair", HTMLInputElement);
  box.checked = parts.showHair.on;
  box.addEventListener("change", () => {
    parts.showHair.set(box.checked);
  });
};

const wireTune = (root: ParentNode, board: KnobBoard<TuneKey>): void => {
  const holder = Dom.find(root, "#tune", HTMLElement);
  board.build(holder, TuneSpecs.specs(Arr.difference(TuneSpecs.keys, LIMIT_KEYS), Option.none()));
  const reset = Dom.el("button", {
    text: "顔の動き・髪の揺れを初期値に戻す（向きの上限も）",
    style: "margin-top:6px",
  });
  reset.addEventListener("click", () => {
    board.reset(TuneSpecs.keys);
  });
  holder.append(reset);
};

const wire =
  (parts: PanelParts) =>
  (at: { readonly root: ParentNode; readonly board: KnobBoard<TuneKey> }): void => {
    wireHair(parts, at.root);
    wireTune(at.root, at.board);
  };

/** @hime5 utsushimi.author.author */
export const Author = { wire };
