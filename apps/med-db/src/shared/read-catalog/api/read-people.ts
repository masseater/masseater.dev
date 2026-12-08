import { Query } from "@masseater.dev/plover";

import { PersonSummariesJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadPeople extends Query.Service<ReadPeople>()({
  success: PersonSummariesJson,
  staleTime: PUBLISHED,
}) {}
