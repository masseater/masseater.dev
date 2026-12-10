import { personSummaries } from "#/catalog-views/index.ts";
import { fromCatalog } from "#/catalog/index.server.ts";
import { served } from "#/read-catalog/served.server.ts";

import { ReadPeople } from "./read-people.ts";

/**
 * @hime5 med-db.read-people.server.read-people-live
 * @stability experimental
 */
export const ReadPeopleLive = ReadPeople.toLayer(served(() => fromCatalog(personSummaries)));
