import { Array as Arr, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { TASTE_STEP } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import type { Resets } from "#/control-panel/resets.ts";
import { Tunings } from "#/keep-settings/index.ts";
import { PHYS_TABLE } from "#/rig/index.ts";

import { Dom } from "./dom.ts";
import { KnobBoard } from "./knob-board.ts";
import { Sliders } from "./sliders.ts";

/** @hime5 utsushimi.tastes.plain */
const PLAIN = 1;

/** @hime5 utsushimi.tastes.taste */
const TASTE = ["taste"] as const;

const tasteSliders = (parts: PanelParts, box: HTMLElement): readonly (() => void)[] =>
  pipe(
    parts.physics,
    Arr.map((phys) => {
      const board = new KnobBoard(phys.tuning, () => {
        Tunings.saveUser(parts.keys, { user: parts.tuning.user, list: parts.physics });
      });
      const spec = {
        label: phys.spec.label ?? phys.spec.id,
        ...PHYS_TABLE.taste,
        step: TASTE_STEP,
        format: Sliders.percent,
      };
      for (const handle of board.build(box, [["taste", spec]])) {
        handle.input.addEventListener("change", parts.director.preview);
      }
      return () => {
        board.resetTo(TASTE, () => PLAIN);
      };
    }),
  );

const toggleOf = (count: number, box: HTMLElement): HTMLElement => {
  const toggle = Dom.el("button", { id: "physuser", className: "ghost", style: "margin-top:4px" });
  let open = false;
  const show = (): void => {
    box.style.display = Branch.pick(open, "", "none");
    toggle.textContent = `${Branch.pick(open, "▾ ", "▸ ")}飾りごとに決める（${count} 個）`;
  };
  toggle.addEventListener("click", () => {
    open = !open;
    show();
  });
  show();
  return toggle;
};

const wire =
  (parts: PanelParts) =>
  (at: { readonly root: HTMLElement; readonly resets: Resets }): void => {
    if (!Arr.isReadonlyArrayNonEmpty(parts.physics)) {
      return;
    }
    const box = Dom.el("div", { id: "physuserbox", style: "display:none" });
    const resets = tasteSliders(parts, box);
    at.root.append(toggleOf(parts.physics.length, box), box);
    at.resets.add(() => {
      for (const reset of resets) {
        reset();
      }
    });
  };

/** @hime5 utsushimi.tastes.tastes */
export const Tastes = { wire };
