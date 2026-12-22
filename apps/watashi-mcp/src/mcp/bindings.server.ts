import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";

import { accessVerify } from "#/auth/index.server.ts";
import type { AccessBindings, Gate } from "#/auth/index.server.ts";

import { watashiLayer } from "./layer.server.ts";
import type { WatashiBindings, WatashiServices } from "./layer.server.ts";

type Run<Services> = ReturnType<typeof runner<Services, never>>;

/** @internal */
export const gateOf = (bindings: WatashiBindings & AccessBindings): Gate<WatashiServices> => {
  const run: Run<WatashiServices> = runner(watashiLayer(bindings));
  return { verify: accessVerify(bindings), run };
};
