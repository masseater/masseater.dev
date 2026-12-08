import { personSummaries } from "#/shared/catalog-views/index.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadPeople } from "./read-people.ts";

/** @hime5 med-db.read-people.server.read-people-live @stability experimental */
export const ReadPeopleLive = ReadPeople.toLayer(served(() => fromCatalog(personSummaries)));
