import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { Hits } from "#/shared/slide/model/slides.ts";

/** @stability experimental */
export class SearchSlides extends Query.Service<SearchSlides>()({
  args: { keyword: Schema.NonEmptyString },
  success: Hits,
  error: PortalFailed,
  ...FRESH,
}) {}
