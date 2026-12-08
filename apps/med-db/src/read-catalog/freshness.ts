import { Schema } from "effect";

/** @hime5 med-db.freshness.published */
export const PUBLISHED = "Infinity";

/** @hime5 med-db.freshness.searched */
export const SEARCHED = "1 minute";

/** @hime5 med-db.freshness.by-id */
export const ById = { id: Schema.Int };
