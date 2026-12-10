import { Schema } from "effect";

import { KindSchema, PeriodSchema, SortSchema } from "#/config/index.ts";

/**
 * @hime5 nimado.search-change.search-change
 * @stability experimental
 */
export const SearchChange = Schema.Struct({
  sort: Schema.optionalKey(SortSchema),
  period: Schema.optionalKey(PeriodSchema),
  kind: Schema.optionalKey(KindSchema),
  from: Schema.optionalKey(Schema.String),
  to: Schema.optionalKey(Schema.String),
  query: Schema.optionalKey(Schema.String),
});

export type SearchChangeValue = typeof SearchChange.Type;
