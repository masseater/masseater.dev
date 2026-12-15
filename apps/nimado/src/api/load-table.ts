import { Table, tablePath } from "@masseater.dev/nimado";
import { Access, Query, withHttpClient } from "@masseater.dev/plover";

import { DataUnavailable } from "./data-unavailable.ts";
import { STALE_TIME, loadJson } from "./load-json.ts";

/** @hime5 nimado.load-table.most-songs */
const MOST_SONGS = 200_000;

/** @stability experimental */
export class LoadTable extends Query.Service<LoadTable>()({
  access: Access.public,
  success: Table,
  maxItems: MOST_SONGS,
  error: DataUnavailable,
  staleTime: STALE_TIME,
}) {}

/**
 * @hime5 nimado.load-table.load-table-layer
 * @stability experimental
 */
export const loadTableLayer = LoadTable.toLayer(withHttpClient(() => loadJson(Table)(tablePath)));
