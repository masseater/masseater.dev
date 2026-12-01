import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { Hits } from "#/entities/slide/model/slides.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class SearchSlides extends Query.Service<SearchSlides>()({
  args: { keyword: Schema.NonEmptyString },
  success: Hits,
  error: PortalFailed,
  ...FRESH,
}) {}
