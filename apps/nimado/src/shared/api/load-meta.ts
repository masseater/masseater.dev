import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { Meta, metaPath } from "@masseater.dev/nimado";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadMeta extends Query.Service<LoadMeta>()("nimado/LoadMeta", {
  success: Meta,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {
  public static readonly layer = this.toLayer(withHttpClient(() => loadJson(Meta)(metaPath)));
}
