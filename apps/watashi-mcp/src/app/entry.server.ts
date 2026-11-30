import { server } from "@masseater.dev/plover/worker";

import { watashiHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({ http: watashiHttp });
