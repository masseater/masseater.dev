import type { Gateway } from "#/features/land-queued-pulls/model/land.ts";

import { listOpenPulls } from "./open-pulls.ts";
import { merge, report, retarget, updateBranch, wasMerged } from "./pull-actions.ts";
import type { Scope } from "./scope.ts";
import { staleness } from "./staleness.ts";

export type Wiring = Readonly<{ scope: Scope; required: ReadonlySet<string> }>;

export const gatewayFor = ({ scope, required }: Wiring): Gateway => ({
  listOpen: listOpenPulls({ scope, required }),
  wasMerged: (branch) => wasMerged({ scope, branch }),
  retarget: (pull) => retarget({ scope, pull }),
  report: (found) => report({ scope, found }),
  staleness: (pull) => staleness({ scope, pull }),
  updateBranch: (found) => updateBranch({ scope, found }),
  merge: (pull) => merge({ scope, pull }),
});
