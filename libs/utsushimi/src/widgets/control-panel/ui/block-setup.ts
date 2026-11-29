import type { TuneKey } from "#/features/keep-settings/index.ts";
import type { PanelView } from "#/widgets/control-panel/model/parts.ts";
import type { Resets } from "#/widgets/control-panel/model/resets.ts";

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
