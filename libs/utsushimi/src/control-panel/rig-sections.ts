import { Array as Arr, Record as Rec, pipe } from "effect";

import { EYE_LABELS, PHYS_LABELS } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { Tunings } from "#/keep-settings/index.ts";
import { EYE_TUNE_TABLE, PHYS_TABLE } from "#/rig/index.ts";
import type { Phys, PhysKnob } from "#/rig/index.ts";

import { Dom } from "./dom.ts";
import { KnobBoard } from "./knob-board.ts";
import type { SectionState } from "./sections.ts";

/** @hime5 utsushimi.rig-sections.phys-keys */
const PHYS_KEYS = ["gain", "stiffness", "damping"] as const satisfies readonly PhysKnob[];

/** @hime5 utsushimi.rig-sections.eye-keys */
const EYE_KEYS = Rec.keys(EYE_TUNE_TABLE);

const physRows = (parts: PanelParts, root: HTMLElement, phys: Phys): (() => void) => {
  root.append(
    Dom.el("div", { text: phys.spec.label ?? phys.spec.id, style: "margin-top:6px;color:#cfd3e0" }),
  );
  const board = new KnobBoard(phys.tuning, () => {
    Tunings.savePhys(parts.keys, parts.physics);
  });
  board.build(
    root,
    pipe(
      PHYS_KEYS,
      Arr.map((key) => [key, { label: PHYS_LABELS[key], ...PHYS_TABLE[key] }] as const),
    ),
  );
  return () => {
    board.reset(PHYS_KEYS);
  };
};

const physicsSection = (parts: PanelParts, sections: SectionState): void => {
  if (!Arr.isReadonlyArrayNonEmpty(parts.physics)) {
    return;
  }
  const root = sections.add("physics", `揺れ物（${parts.physics.length} 個）`);
  const resets = pipe(
    parts.physics,
    Arr.map((phys) => physRows(parts, root, phys)),
  );
  const reset = Dom.el("button", { text: "揺れ物を初期値に戻す", style: "margin-top:6px" });
  reset.addEventListener("click", () => {
    for (const each of resets) {
      each();
    }
  });
  root.append(reset);
};

const eyeHead = (parts: PanelParts, root: HTMLElement): void => {
  root.append(
    Dom.el("div", {
      text: "まばたきのあと、瞳がぷるんと揺れます。「まばたきさせる」を押すと、すぐに見られます。0 にすると、その動きは無くなります。",
      style: "color:#9aa0b0;margin-bottom:6px",
    }),
  );
  const blink = Dom.el("button", {
    id: "blinkNow",
    text: "まばたきさせる",
    style: "margin-bottom:6px",
  });
  blink.addEventListener("click", parts.director.blinkNow);
  root.append(blink);
};

const eyeSection = (parts: PanelParts, sections: SectionState): void => {
  const { eyeTune } = parts.tuning;
  const root = sections.add("eye", "瞳の動き（ぷるん・うるみ）");
  eyeHead(parts, root);
  const board = new KnobBoard(eyeTune, () => {
    Tunings.saveEye(parts.keys, eyeTune);
  });
  board.build(
    root,
    pipe(
      EYE_KEYS,
      Arr.map((key) => [key, { label: EYE_LABELS[key], ...EYE_TUNE_TABLE[key] }] as const),
    ),
  );
  const reset = Dom.el("button", { text: "瞳の動きを初期値に戻す", style: "margin-top:6px" });
  reset.addEventListener("click", () => {
    board.reset(EYE_KEYS);
  });
  root.append(reset);
};

const wire =
  (parts: PanelParts) =>
  (sections: SectionState): void => {
    physicsSection(parts, sections);
    eyeSection(parts, sections);
  };

/** @hime5 utsushimi.rig-sections.rig-sections */
export const RigSections = { wire };
