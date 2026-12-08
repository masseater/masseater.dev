import type { PanelView } from "#/control-panel/parts.ts";
import type { Resets } from "#/control-panel/resets.ts";
import type { TuneKey } from "#/keep-settings/index.ts";

import type { KnobBoard } from "./knob-board.ts";
import type { Manual } from "./manual.ts";
import type { SectionState } from "./sections.ts";

export interface PanelTools {
  readonly manual: Manual;
  readonly board: KnobBoard<TuneKey>;
  readonly resets: Resets;
}

export interface BlockSetup {
  readonly view: PanelView;
  readonly sections: SectionState;
  readonly tools: PanelTools;
}
