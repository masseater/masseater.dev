import { server } from "@masseater.dev/plover/worker";

import { catalogLayer } from "#/shared/catalog/index.server.ts";

/** @hime5 med-db.entry.server.worker @stability experimental */
export const worker = server({ layer: catalogLayer });
