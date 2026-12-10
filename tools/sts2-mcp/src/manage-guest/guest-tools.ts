import type { GameStateType } from "@masseater.dev/sts2-protocol";
import { Array as Arr, Effect, Option, pipe } from "effect";

import { Vm, defineTool, guest, recovered, waitReady } from "#/api/index.ts";
import type { Output, Services } from "#/api/index.ts";
import { Sts2Failed } from "#/errors.ts";
import {
  deployScript,
  inspectScript,
  launchScript,
  logScript,
  stopScript,
} from "#/manage-guest/guest-scripts.ts";
import { deployPlan, inspectionOf, launchMods } from "#/manage-guest/start-plan.ts";
import {
  DEFAULT_LOG_LINES,
  EMPTY_SCHEMA,
  GUEST_OUTPUT,
  LOGS_SCHEMA,
  MIN_INSTANCES,
  START_OUTPUT,
  START_SCHEMA,
  instanceOf,
} from "#/request/index.ts";
import type { LogsRequest, StartRequest } from "#/request/index.ts";
import { json } from "#/tool-result.ts";

/** @hime5 sts2-mcp.guest-tools.success */
const SUCCESS = 0;

const succeeded = Effect.fn("tools.succeeded")(function* succeeded(script: string) {
  const vm = yield* Vm;
  const output: Output = yield* vm.guest(script);
  return yield* Effect.filterOrFail(
    Effect.succeed(output),
    ({ exitCode }) => exitCode === SUCCESS,
    ({ exitCode, output: printed }) =>
      Sts2Failed.make({ message: `exit ${String(exitCode)}\n${printed}` }),
  );
});

const briefOf = (states: readonly GameStateType[]): readonly Readonly<Record<string, unknown>>[] =>
  pipe(
    states,
    Arr.map((game, instance) => ({
      instance,
      port: game.bridge.port,
      scene: game.scene,
    })),
  );

const allReady = (count: number): Effect.Effect<readonly GameStateType[], Sts2Failed, Services> =>
  Effect.forEach(Arr.makeBy(count, Number), waitReady, { concurrency: "unbounded" });

const start = Effect.fn("tools.start")(
  function* start(request: StartRequest) {
    const vm = yield* Vm;
    const ref = Option.fromNullishOr(request.ref);
    const inspected = yield* ref.pipe(inspectScript, succeeded);
    const starting = { request, inspection: inspectionOf(inspected.output) };
    const plan = deployPlan(starting);
    yield* Option.match(plan, {
      onNone: () => Effect.void,
      onSome: (deploy) => succeeded(deployScript(deploy)),
    });
    const count = request.instances ?? MIN_INSTANCES;
    const launched = yield* succeeded(
      launchScript({ instances: count, mods: launchMods(starting) }),
    );
    const states = yield* vm.openTunnel(count).pipe(
      Effect.andThen(allReady(count)),
      Effect.mapError(({ message }) =>
        Sts2Failed.make({ message: `${launched.output}\n${message}` }),
      ),
    );
    return yield* json({
      deployed: Option.isSome(plan),
      instances: briefOf(states),
      output: launched.output,
    });
  },
  Effect.catchTag("Sts2Failed", recovered),
);

const stop = Effect.fn("tools.stop")(
  function* stop() {
    return yield* guest(stopScript);
  },
  Effect.catchTag("Sts2Failed", recovered),
);

const logs = Effect.fn("tools.logs")(
  function* logs({ instance, lines }: LogsRequest) {
    return yield* guest(
      logScript({ instance: instanceOf(instance), lines: lines ?? DEFAULT_LOG_LINES }),
    );
  },
  Effect.catchTag("Sts2Failed", recovered),
);

/**
 * @hime5 sts2-mcp.guest-tools.guest-tools
 * @internal
 */
export const guestTools = [
  defineTool({
    name: "sts2_start",
    description:
      "Builds AgentBridge and the mods when the ref or mods differ from what is installed, then starts the game and waits until every instance answers.",
    inputSchema: START_SCHEMA,
    outputSchema: START_OUTPUT,
    handle: start,
  }),
  defineTool({
    name: "sts2_stop",
    description: "Closes every game running in the VM.",
    inputSchema: EMPTY_SCHEMA,
    outputSchema: GUEST_OUTPUT,
    handle: stop,
  }),
  defineTool({
    name: "sts2_logs",
    description:
      "Returns the end of an instance's game log, where mod exceptions and load results show.",
    inputSchema: LOGS_SCHEMA,
    outputSchema: GUEST_OUTPUT,
    handle: logs,
  }),
];
