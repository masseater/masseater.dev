import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PersonDetailJson } from "#/catalog-views/index.ts";
import { PUBLISHED, ById } from "#/read-catalog/freshness.ts";

/** @stability experimental */
export class ReadPerson extends Query.Service<ReadPerson>()({
  access: Access.public,
  args: ById,
  success: Schema.NullOr(PersonDetailJson),
  staleTime: PUBLISHED,
}) {}
