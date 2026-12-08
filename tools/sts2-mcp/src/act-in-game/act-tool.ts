import { Effect } from "effect";

import { act, defineTool, recovered, settle, tunnelTo } from "#/api/index.ts";
import { ACT_OUTPUT, ACT_SCHEMA, instanceOf } from "#/request/index.ts";
import type { ActRequest } from "#/request/index.ts";
import { json } from "#/tool-result.ts";

const perform = Effect.fn("tools.perform")(
  function* perform({ instance, action }: ActRequest) {
    const target = instanceOf(instance);
    yield* tunnelTo(target);
    const result = yield* act({ instance: target, action });
    const after = yield* settle(target);
    return yield* json({ result, state: after });
  },
  Effect.catchTag("Sts2Failed", recovered),
);

/** @internal */
export const actTool = defineTool({
  name: "sts2_act",
  description:
    "Performs one action in a game instance, waits for the screen to settle, and returns the result with the new state.",
  inputSchema: ACT_SCHEMA,
  outputSchema: ACT_OUTPUT,
  handle: perform,
});
