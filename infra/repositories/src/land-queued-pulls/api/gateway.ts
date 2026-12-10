import type { Gateway } from "#/land-queued-pulls/model/index.ts";

import { abandon, fastForward, inFlight, openBatch } from "./batch-pull.ts";
import { listOpenPulls } from "./open-pulls.ts";
import {
  disableAutoMerge,
  merge,
  report,
  retarget,
  updateBranch,
  wasMerged,
} from "./pull-actions.ts";
import type { Scope } from "./scope.ts";
import { staleness } from "./staleness.ts";

/** @hime5 repositories.api.gateway.wiring */
export type Wiring = Readonly<{ scope: Scope; required: ReadonlySet<string> }>;

export const gatewayFor = ({ scope, required }: Wiring): Gateway => ({
  listOpen: listOpenPulls({ scope, required }),
  wasMerged: (branch) => wasMerged({ scope, branch }),
  retarget: (pull) => retarget({ scope, pull }),
  report: (found) => report({ scope, found }),
  disableAutoMerge: (pull) => disableAutoMerge({ scope, pull }),
  staleness: (pull) => staleness({ scope, pull }),
  updateBranch: (found) => updateBranch({ scope, found }),
  merge: (pull) => merge({ scope, pull }),
  inFlight: inFlight({ scope, required }),
  openBatch: (pulls) => openBatch({ scope, pulls }),
  fastForward: (batch) => fastForward({ scope, batch }),
  abandon: ({ batch, reason }) => abandon({ scope, batch, reason }),
});
