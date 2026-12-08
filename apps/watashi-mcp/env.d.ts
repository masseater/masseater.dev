import type { WebEnv } from "./alchemy.run.ts";
import type { TraitBuilder } from "./src/build-traits/index.ts";

declare module "cloudflare:workers" {
  namespace Cloudflare {
    interface Env extends WebEnv {
      TRAIT_BUILDER: DurableObjectNamespace<TraitBuilder>;
    }
  }
}
