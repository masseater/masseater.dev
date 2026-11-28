import type { CallToolResult } from "@modelcontextprotocol/server";
import { Effect, Option } from "effect";

import {
  INSTANCE_SCHEMA,
  SHOT_SCHEMA,
  STATE_OUTPUT,
  instanceOf,
} from "#/entities/request/index.ts";
import type { InstanceRequest, ShotRequest } from "#/entities/request/index.ts";
import { Vm, defineTool, recovered, screenshot, state, tunnelTo } from "#/shared/api/index.ts";
import type { Services } from "#/shared/api/index.ts";
import { json, png } from "#/shared/lib/tool-result.ts";

const readState = Effect.fn("tools.readState")(
  function* readState({ instance }: InstanceRequest) {
    const target = instanceOf(instance);
    yield* tunnelTo(target);
    const current = yield* state(target);
    return yield* json(current);
  },
  Effect.catchTag("Sts2Failed", recovered),
);

const ofInstance = Effect.fn("tools.ofInstance")(function* ofInstance(instance: number) {
  yield* tunnelTo(instance);
  const bytes = yield* screenshot(instance);
  return png(bytes);
});

const ofDesktop = Effect.fn("tools.ofDesktop")(function* ofDesktop() {
  const vm = yield* Vm;
  const bytes = yield* vm.desktopScreenshot;
  return png(bytes);
});

const capture = ({ instance }: ShotRequest): Effect.Effect<CallToolResult, never, Services> =>
  Option.match(Option.fromNullishOr(instance), {
    onNone: ofDesktop,
    onSome: ofInstance,
  }).pipe(Effect.catchTag("Sts2Failed", recovered));

/** @internal */
export const observeTools = [
  defineTool({
    name: "sts2_state",
    description:
      "Returns the instance's current screen, run, combat and the controls that can be pressed.",
    inputSchema: INSTANCE_SCHEMA,
    outputSchema: STATE_OUTPUT,
    handle: readState,
  }),
  defineTool({
    name: "sts2_screenshot",
    description:
      "Returns a PNG of one game instance's window, or of the whole VM desktop when no instance is given.",
    inputSchema: SHOT_SCHEMA,
    handle: capture,
  }),
];
