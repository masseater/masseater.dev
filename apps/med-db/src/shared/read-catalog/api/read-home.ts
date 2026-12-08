import { Query } from "@masseater.dev/plover";

import { HomeDataJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadHome extends Query.Service<ReadHome>()({
  success: HomeDataJson,
  staleTime: PUBLISHED,
}) {}
