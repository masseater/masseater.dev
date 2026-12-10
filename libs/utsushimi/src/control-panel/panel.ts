import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import type { PanelParts } from "#/control-panel/parts.ts";
import { Resets } from "#/control-panel/resets.ts";
import { Tunings } from "#/keep-settings/index.ts";

import { Blocks } from "./blocks.ts";
import { KnobBoard } from "./knob-board.ts";
import { Manual } from "./manual.ts";
import { Shell } from "./shell.ts";
import { Starts } from "./starts.ts";

/** @hime5 utsushimi.panel.panel-handle */
export interface PanelHandle {
  readonly tick: () => void;
}

/** @internal */
export const mount = (
  parts: PanelParts,
): Effect.Effect<PanelHandle, never, HttpClient.HttpClient> =>
  Effect.gen(function* panel() {
    const view = Shell.insert(parts);
    const sections = Shell.sectionsOf(parts, view.root);
    const manual = new Manual(parts, view.root);
    const tools = {
      manual,
      board: new KnobBoard(parts.tuning.tune, () => {
        Tunings.saveTune(parts.keys, parts.tuning.tune);
      }),
      resets: new Resets(),
    };
    Blocks.build(parts)({ view, sections, tools });
    yield* Starts.begin(parts)(view);
    return { tick: manual.sync };
  });
