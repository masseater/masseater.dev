import type { PanelParts } from "#/control-panel/parts.ts";

import { Author } from "./author.ts";
import type { BlockSetup } from "./block-setup.ts";
import { Dom } from "./dom.ts";
import { Feelings } from "./feel.ts";
import { Limits } from "./limits.ts";
import { Lip } from "./lip.ts";
import { RigSections } from "./rig-sections.ts";
import { Vowels } from "./vowels.ts";

const resetAll = (setup: BlockSetup): void => {
  const reset = Dom.el("button", {
    id: "prefreset",
    className: "wide",
    text: "好みを全部もとに戻す",
    title:
      "動きの好み・向きの上限・マイクの口パク・母音の口の大きさを、このキャラの初期値に戻します（覚えた声は、消しません）",
    style: "margin-top:14px",
  });
  reset.addEventListener("click", setup.tools.resets.runAll);
  Dom.find(setup.view.root, "#p_reset", HTMLElement).append(reset);
};

const build =
  (parts: PanelParts) =>
  (setup: BlockSetup): void => {
    const { root } = setup.view;
    const { resets } = setup.tools;
    Feelings.wire(parts)({ root, resets });
    Limits.wire(parts)({ root, tools: setup.tools });
    Author.wire(parts)({ root, board: setup.tools.board });
    RigSections.wire(parts)(setup.sections);
    Vowels.wire(parts)({ root, resets });
    Lip.wire(parts)({ view: setup.view, resets });
    resetAll(setup);
  };

/** @hime5 utsushimi.preferences.preferences */
export const Preferences = { build };
