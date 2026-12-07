import { server } from "@masseater.dev/plover/worker";

import { INTAKE_PATHS } from "#/shared/config/index.ts";

import { watashiHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({ http: watashiHttp, open: INTAKE_PATHS });
