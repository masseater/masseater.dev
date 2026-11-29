import { Query } from "@effect/ui";
import { Meta, metaPath } from "@masseater.dev/nimado";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson, withClient } from "./load-json.ts";

/** @stability experimental */
export class LoadMeta extends Query.Service<LoadMeta>()("nimado/LoadMeta", {
  success: Meta,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {
  public static readonly layer = this.toLayer(withClient(() => loadJson(Meta)(metaPath)));
}
