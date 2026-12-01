import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { SearchResultsJson } from "#/entities/catalog/index.ts";
import { SEARCHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class SearchCatalog extends Query.Service<SearchCatalog>()({
  args: { keyword: Schema.String },
  success: SearchResultsJson,
  staleTime: SEARCHED,
}) {}
