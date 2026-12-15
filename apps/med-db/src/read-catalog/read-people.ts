import { Access, Query } from "@masseater.dev/plover";

import { PersonSummariesJson } from "#/catalog-views/index.ts";
import { PUBLISHED } from "#/read-catalog/freshness.ts";

/** @hime5 med-db.read-people.most-people */
const MOST_PEOPLE = 5000;

/** @stability experimental */
export class ReadPeople extends Query.Service<ReadPeople>()({
  access: Access.public,
  success: PersonSummariesJson,
  maxItems: MOST_PEOPLE,
  staleTime: PUBLISHED,
}) {}
