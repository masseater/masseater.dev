import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import { Tunings } from "#/features/keep-settings/index.ts";
import type { PanelParts } from "#/widgets/control-panel/model/parts.ts";
import { Resets } from "#/widgets/control-panel/model/resets.ts";

import { Blocks } from "./blocks.ts";
import { KnobBoard } from "./knob-board.ts";
import { Manual } from "./manual.ts";
import { Shell } from "./shell.ts";
import { Starts } from "./starts.ts";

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
