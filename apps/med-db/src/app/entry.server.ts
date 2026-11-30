import { server } from "@masseater.dev/plover/worker";

import { medDbHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({ http: medDbHttp });
