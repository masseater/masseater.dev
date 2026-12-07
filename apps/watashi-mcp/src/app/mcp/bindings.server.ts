import { runner } from "@r_masseater/masseater-utils/workers-tracing/effect";
import type { Run } from "@r_masseater/masseater-utils/workers-tracing/effect";

import { ownerGuard } from "#/entities/api-token/index.server.ts";
import type { AccessBindings, Gate } from "#/entities/api-token/index.server.ts";

import { watashiLayer } from "./layer.server.ts";
import type { WatashiBindings, WatashiServices } from "./layer.server.ts";

/** @internal */
export const gateOf = (bindings: WatashiBindings & AccessBindings): Gate<WatashiServices> => {
  const run: Run<WatashiServices> = runner(watashiLayer(bindings));
  return { guard: ownerGuard(bindings), run };
};
