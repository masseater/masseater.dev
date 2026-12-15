import { Meta, metaPath } from "@masseater.dev/nimado";
import { Access, Query, withHttpClient } from "@masseater.dev/plover";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadMeta extends Query.Service<LoadMeta>()({
  access: Access.public,
  success: Meta,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {}

/**
 * @hime5 nimado.load-meta.load-meta-layer
 * @stability experimental
 */
export const loadMetaLayer = LoadMeta.toLayer(withHttpClient(() => loadJson(Meta)(metaPath)));
