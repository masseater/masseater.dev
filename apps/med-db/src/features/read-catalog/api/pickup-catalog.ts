import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PickupJson } from "#/entities/catalog/index.ts";
import { PUBLISHED } from "#/features/read-catalog/model/freshness.ts";

/** @stability experimental */
export class PickupCatalog extends Query.Service<PickupCatalog>()({
  args: { round: Schema.Int },
  success: PickupJson,
  staleTime: PUBLISHED,
}) {}
