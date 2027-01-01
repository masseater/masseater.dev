import { Containers, Workers } from "@alchemy.run/cloudflare";
import type { RequestsRpc } from "@r_masseater/holon";
import { Random } from "alchemy/Random";
import { Effect } from "effect";

import type { ClaudeMeter } from "./claude-meter.ts";

/** @hime5 repositories.holon-bindings.holon */
const HOLON = { stack: "masseater-dev-holon", stage: "prod" } as const;

/**
 * @hime5 repositories.holon-bindings.holon-bindings
 * @internal
 */
export const holonBindings = Effect.gen(function* holonBindings() {
  const holon = yield* Workers.Worker.ref("Holon", HOLON);
  const { text } = yield* Random.ref("WakeSecret", HOLON);
  return {
    HOLON_REQUESTS: Workers.WorkerEntrypoint<RequestsRpc>(holon, "Requests"),
    HOLON_WAKE_SECRET: text,
    CLAUDE_METER: Containers.Container<ClaudeMeter>("ClaudeMeter", {
      schedulingPolicy: "durable_object",
      className: "ClaudeMeter",
    }),
  };
});
