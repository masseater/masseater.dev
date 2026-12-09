import { Schema } from "effect";

/** @hime5 med-db.text-search.max-keyword */
const MAX_KEYWORD = 100;

/** @hime5 med-db.text-search.keyword */
export const Keyword = Schema.String.check(Schema.isMaxLength(MAX_KEYWORD));

/** @hime5 med-db.text-search.text-search */
export const TextSearch = Schema.Struct({ keyword: Schema.optional(Keyword) });

export type TextFilter = typeof TextSearch.Type;
