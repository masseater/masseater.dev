import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PersonDetailJson } from "#/shared/catalog-views/index.ts";
import { PUBLISHED, ById } from "#/shared/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadPerson extends Query.Service<ReadPerson>()({
  args: ById,
  success: Schema.NullOr(PersonDetailJson),
  staleTime: PUBLISHED,
}) {}
