import { server } from "@r_masseater/plover/worker";

import { upstreamsLayer } from "#/api/index.server.ts";

/**
 * @hime5 portal.entry.server.worker
 * @stability experimental
 */
export const worker = server({ layer: upstreamsLayer });
