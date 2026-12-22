import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Hits } from "#/slide/slides.ts";

/** @hime5 portal.search-slides.most-hits */
const MOST_HITS = 200;

/** @stability experimental */
export class SearchSlides extends queryService<SearchSlides>()({
  access: ownerAccess(),
  args: { keyword: Schema.NonEmptyString },
  success: Hits,
  maxItems: MOST_HITS,
  error: PortalFailed,
  ...FRESH,
}) {}
