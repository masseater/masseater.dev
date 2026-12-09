import { Schema } from "effect";

import { VIDEO_KINDS } from "#/catalog/index.ts";
import { Keyword } from "#/text-search.ts";

/** @hime5 med-db.video-search.video-search */
export const VideoSearch = Schema.Struct({
  keyword: Schema.optional(Keyword),
  kind: Schema.optional(Schema.Literals(VIDEO_KINDS)),
});

export type VideoFilter = typeof VideoSearch.Type;
