import type { Option } from "effect";

import type { PartRunner, Plugins, Samples } from "#/plugin/index.ts";
import type { Bus, Ledger } from "#/studio/index.ts";

import type { Timing } from "./placements.ts";
import type { Rack } from "./rack.ts";

/** @hime5 fumx-studio.render-song.context.session */
export interface Session {
  readonly samples: Samples;
  readonly plugins: Plugins;
  readonly log: Ledger;
  readonly progress: (share: number, label: string) => void;
  readonly parts: Option.Option<PartRunner>;
}

/** @hime5 fumx-studio.render-song.context */
export interface Context extends Rack, Timing {
  readonly session: Session;
  readonly buses: ReadonlyMap<string, Bus>;
}
