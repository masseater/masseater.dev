import { Option, Predicate, Record as Rec, Schema, pipe } from "effect";

export const TableSchema = Schema.Record(Schema.String, Schema.Unknown);

export type Table = typeof TableSchema.Type;

const JSON_TEXT = Schema.fromJsonString(Schema.Unknown);
const PRETTY_TEXT = Schema.fromJsonString(Schema.Unknown, { space: 1 });

const tableOf = (value: unknown): Table =>
  Option.getOrElse(Schema.decodeUnknownOption(TableSchema)(value), (): Table => ({}));

const numbersOf = (value: unknown): Readonly<Record<string, number>> =>
  pipe(tableOf(value), Rec.filter(Predicate.isNumber));

const finiteOf = (value: unknown): Readonly<Record<string, number>> =>
  pipe(numbersOf(value), Rec.filter(Number.isFinite));

const jsonOf = (value: unknown): string =>
  Option.getOrElse(Schema.encodeUnknownOption(JSON_TEXT)(value), () => "");

const prettyOf = (value: unknown): string =>
  Option.getOrElse(Schema.encodeUnknownOption(PRETTY_TEXT)(value), () => "");

/** @hime5 utsushimi.values.values */
export const Values = { tableOf, numbersOf, finiteOf, jsonOf, prettyOf };
