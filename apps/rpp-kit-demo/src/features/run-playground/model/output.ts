import { UiSchema } from "@effect/ui";
import { Schema } from "effect";

const Kind = Schema.Literals(["log", "warn", "error", "type"]);

/** @stability experimental */
export const LineSchema = Schema.Struct({ kind: Kind, text: Schema.String });

/** @stability experimental */
export type Line = typeof LineSchema.Type;

const EntrySchema = Schema.Struct({ id: Schema.Int, kind: Kind, text: Schema.String });

/** @stability experimental */
export type Entry = typeof EntrySchema.Type;

/** @stability experimental */
export const Output = UiSchema.TaggedEnum({
  Pending: {},
  Ran: { entries: Schema.Array(EntrySchema) },
});

/** @stability experimental */
export type OutputValue = typeof Output.Type;

/** @stability experimental */
export type Report = (output: OutputValue) => void;
