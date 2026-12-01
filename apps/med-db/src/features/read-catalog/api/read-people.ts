import { Query } from "@masseater.dev/plover";

import { PersonSummariesJson } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadPeople extends Query.Service<ReadPeople>()({
  success: PersonSummariesJson,
  staleTime: PUBLISHED,
}) {}
