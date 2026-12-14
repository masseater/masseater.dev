import type { SecretsStore } from "@alchemy.run/cloudflare";
import { Context } from "effect";
import type { Effect } from "effect";

/**
 * The secret that a request must carry in `x-plover-probe` to open the probe
 * page and run the probe command. The stack's providers give it, so that
 * plover does not name the stack that keeps it.
 *
 * @internal
 */
export class PloverProbeSecret extends Context.Service<
  PloverProbeSecret,
  Effect.Effect<SecretsStore.Secret>
>()("@masseater.dev/plover/deploy-site/probe-secret/PloverProbeSecret") {
  public readonly kind = "Environment" as const;
}
