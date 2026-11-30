import { providers, state } from "@alchemy.run/cloudflare";
import { withWorkersTracing } from "@r_masseater/masseater-utils/workers-tracing/alchemy";

import { TRACE_DESTINATION } from "#/shared/config/index.ts";

const tracedProviders = withWorkersTracing({ destinations: [TRACE_DESTINATION] });

/** @internal */
export const tracedStackProps = { providers: tracedProviders(providers()), state: state() };
