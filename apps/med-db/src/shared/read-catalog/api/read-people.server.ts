import { personSummaries } from "#/shared/catalog-views/index.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadPeople } from "./read-people.ts";

/** @stability experimental */
export const ReadPeopleLive = ReadPeople.toLayer(served(() => fromCatalog(personSummaries)));
