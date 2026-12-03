import { Array as Arr, pipe } from "effect";

import { SHAPE_TABLE } from "#/entities/rig/index.ts";
import type { ShapeKnob } from "#/entities/rig/index.ts";
import { Tunings } from "#/features/keep-settings/index.ts";
import type { Vowel } from "#/shared/lib/vowels.ts";
import { SHAPE_LABELS, VOWEL_KANA } from "#/widgets/control-panel/model/labels.ts";
import type { PanelParts } from "#/widgets/control-panel/model/parts.ts";

import { Dom } from "./dom.ts";
import { KnobBoard } from "./knob-board.ts";
import { Sliders } from "./sliders.ts";
import type { SliderSpec } from "./sliders.ts";

const SHAPE_KEYS: readonly ShapeKnob[] = ["open", "width", "offset"];

export interface VowelGroup {
  readonly element: HTMLElement;
  readonly reset: () => void;
}

const shapeSpec = (key: ShapeKnob): SliderSpec => {
  const spec = { label: SHAPE_LABELS[key], ...SHAPE_TABLE[key] };
  if (key === "offset") {
    return spec;
  }
  return { ...spec, format: Sliders.percent };
};

const vowelGroup = (parts: PanelParts, vowel: Vowel, box: HTMLElement): VowelGroup => {
  const element = Dom.el("div", { style: "display:none" });
  box.append(element);
  const board = new KnobBoard(parts.tuning.shapes[vowel], () => {
    Tunings.saveShapes(parts.keys, parts.tuning.shapes);
  });
  board.build(
    element,
    pipe(
      SHAPE_KEYS,
      Arr.map((key) => [key, shapeSpec(key)] as const),
    ),
  );
  const again = Dom.el("button", {
    text: `「${VOWEL_KANA[vowel]}」を初期値に戻す`,
    style: "margin-top:4px",
  });
  again.addEventListener("click", () => {
    board.reset(SHAPE_KEYS);
  });
  element.append(again);
  return {
    element,
    reset: (): void => {
      board.reset(SHAPE_KEYS);
    },
  };
};

export const VowelGroups = { make: vowelGroup };
