import { server } from "@masseater.dev/plover/worker";
import { env } from "cloudflare:workers";
import { Layer } from "effect";

import { CatalogDb, catalogDbOf } from "#/shared/db/index.server.ts";

import { medDbHttp } from "./http.server.ts";

/** @stability experimental */
export const worker = server({
  http: medDbHttp,
  layer: Layer.sync(CatalogDb)(() => catalogDbOf(env.DB)),
});
