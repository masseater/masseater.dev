import { Access, Query } from "@masseater.dev/plover";

import { PersonSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadPeople extends Query.Service<ReadPeople>()({
  access: Access.public,
  success: PersonSummariesJson,
  staleTime: PUBLISHED,
}) {}
