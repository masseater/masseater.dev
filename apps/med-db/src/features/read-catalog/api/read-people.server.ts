import { personSummaries } from "#/entities/catalog/index.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { fromCatalog } from "#/shared/catalog/index.server.ts";

import { ReadPeople } from "./read-people.ts";

/** @stability experimental */
export const ReadPeopleLive = ReadPeople.toLayer(served(() => fromCatalog(personSummaries)));
