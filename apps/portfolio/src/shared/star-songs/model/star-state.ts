import { Schema } from "effect";

/** @stability experimental */
export const StarsSchema = Schema.Union([
  Schema.Struct({ status: Schema.Literal("found"), count: Schema.Int, starred: Schema.Boolean }),
  Schema.Struct({ status: Schema.Literal("missing") }),
]);

/** @stability experimental */
export type StarState = typeof StarsSchema.Type;

/** @stability experimental */
export const CountsSchema = Schema.Union([
  Schema.Struct({
    status: Schema.Literal("found"),
    counts: Schema.Record(Schema.String, Schema.Int),
  }),
  Schema.Struct({ status: Schema.Literal("missing") }),
]);

/** @stability experimental */
export type CountsState = typeof CountsSchema.Type;

/** @stability experimental */
export const toggleStar =
  (starred: boolean) =>
  (current: StarState): StarState => {
    if (current.status === "missing") {
      return current;
    }
    return {
      status: "found",
      starred,
      count: current.count - Number(current.starred) + Number(starred),
    };
  };
