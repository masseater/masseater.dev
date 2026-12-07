import { server } from "@masseater.dev/plover/worker";

import { catalogLayer } from "#/shared/catalog/index.server.ts";

/** @stability experimental */
export const worker = server({ layer: catalogLayer });
