import { server } from "@masseater.dev/plover/worker";

import { upstreamsLayer } from "#/shared/api/index.server.ts";

/** @stability experimental */
export const worker = server({ layer: upstreamsLayer });
