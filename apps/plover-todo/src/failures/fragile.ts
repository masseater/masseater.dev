import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

/**
 * A query that dies on the Worker the first time it runs after `Collapse`.
 *
 * @stability experimental
 */
export class Fragile extends Query.Service<Fragile>()({
  success: Schema.String,
  staleTime: 0,
}) {}
