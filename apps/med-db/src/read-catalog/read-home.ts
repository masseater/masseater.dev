import { Access, Query } from "@masseater.dev/plover";

import { HomeDataJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadHome extends Query.Service<ReadHome>()({
  access: Access.public,
  success: HomeDataJson,
  staleTime: PUBLISHED,
}) {}
