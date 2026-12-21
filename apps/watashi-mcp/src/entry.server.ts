import { server } from "@r_masseater/plover/worker";

import { watashiHttp } from "./http.server.ts";

/**
 * @hime5 watashi-mcp.entry.server.worker
 * @stability experimental
 */
export const worker = server({ http: watashiHttp });
