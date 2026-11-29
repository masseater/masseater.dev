import { Query } from "@effect/ui";
import { Table, tablePath } from "@masseater.dev/nimado";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson, withClient } from "./load-json.ts";

/** @stability experimental */
export class LoadTable extends Query.Service<LoadTable>()("nimado/LoadTable", {
  success: Table,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {
  public static readonly layer = this.toLayer(withClient(() => loadJson(Table)(tablePath)));
}
