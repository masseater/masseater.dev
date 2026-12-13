import { withHttpClient } from "@masseater.dev/effect-ui";
import { Table, tablePath } from "@masseater.dev/nimado";
import { Query } from "effect/ui";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @stability experimental */
export class LoadTable extends Query.Service<LoadTable>()("nimado/LoadTable", {
  success: Table,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {}

/**
 * @hime5 nimado.load-table.load-table-layer
 * @stability experimental
 */
export const loadTableLayer = LoadTable.toLayer(withHttpClient(() => loadJson(Table)(tablePath)));
