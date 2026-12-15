import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Hits } from "#/slide/slides.ts";

/** @hime5 portal.search-slides.most-hits */
const MOST_HITS = 200;

/** @stability experimental */
export class SearchSlides extends Query.Service<SearchSlides>()({
  access: Access.owner,
  args: { keyword: Schema.NonEmptyString },
  success: Hits,
  maxItems: MOST_HITS,
  error: PortalFailed,
  ...FRESH,
}) {}
