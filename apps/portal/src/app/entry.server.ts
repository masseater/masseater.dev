import { server } from "@masseater.dev/plover/worker";

import { upstreamsLayer } from "#/shared/api/index.server.ts";

/** @hime5 portal.entry.server.worker @stability experimental */
export const worker = server({ layer: upstreamsLayer });
