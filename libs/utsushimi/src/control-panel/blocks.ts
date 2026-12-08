import type { PanelParts } from "#/control-panel/parts.ts";

import type { BlockSetup } from "./block-setup.ts";
import { Chrome } from "./chrome.ts";
import { Export } from "./export.ts";
import { Expressions } from "./expressions.ts";
import { Mic } from "./mic.ts";
import { Modes } from "./modes.ts";
import { Obs } from "./obs.ts";
import { Placement } from "./placement.ts";
import { Preferences } from "./preferences.ts";

const build =
  (parts: PanelParts) =>
  (setup: BlockSetup): void => {
    const { root } = setup.view;
    Preferences.build(parts)(setup);
    Export.wire(parts)(setup.sections);
    Expressions.wire(parts)(root);
    Chrome.wire(parts)(root);
    Modes.wire(parts)(setup.view);
    Mic.wire(parts)(setup.view);
    Obs.wire(parts)(root);
    Placement.wire(parts)(root);
  };

/** @hime5 utsushimi.blocks.blocks */
export const Blocks = { build };
