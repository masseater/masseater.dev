import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

/**
 * A stream that sends two numbers and then dies on the Worker.
 *
 * @stability experimental
 */
export class Ticks extends Query.StreamService<Ticks>()({
  success: Schema.Finite,
}) {}
