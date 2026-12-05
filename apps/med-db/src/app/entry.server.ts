import { server } from "@masseater.dev/plover/worker";

import { catalogLayer } from "#/shared/catalog/index.server.ts";

import { medDbHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({ http: medDbHttp, layer: catalogLayer });
