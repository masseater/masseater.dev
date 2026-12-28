import { Workers } from "@alchemy.run/cloudflare";
import type { RequestsRpc } from "@r_masseater/holon";
import { Effect } from "effect";

/** @hime5 repositories.holon-bindings.holon */
const HOLON = { stack: "masseater-dev-holon", stage: "prod" } as const;

/**
 * @hime5 repositories.holon-bindings.holon-bindings
 * @internal
 */
export const holonBindings = Effect.gen(function* holonBindings() {
  const holon = yield* Workers.Worker.ref("Holon", HOLON);
  return { HOLON_REQUESTS: Workers.WorkerEntrypoint<RequestsRpc>(holon, "Requests") };
});
