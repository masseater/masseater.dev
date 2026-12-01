import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PersonDetailJson } from "#/entities/catalog/index.ts";
import { PUBLISHED, ById } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class ReadPerson extends Query.Service<ReadPerson>()({
  args: ById,
  success: Schema.NullOr(PersonDetailJson),
  staleTime: PUBLISHED,
}) {}
