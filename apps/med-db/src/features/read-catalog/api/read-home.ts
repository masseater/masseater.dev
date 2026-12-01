import { Query } from "@masseater.dev/plover";

import { HomeDataJson } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadHome extends Query.Service<ReadHome>()({
  success: HomeDataJson,
  staleTime: PUBLISHED,
}) {}
