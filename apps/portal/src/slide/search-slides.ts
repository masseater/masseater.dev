import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Hits } from "#/slide/slides.ts";

/** @stability experimental */
export class SearchSlides extends Query.Service<SearchSlides>()({
  access: Access.owner,
  args: { keyword: Schema.NonEmptyString },
  success: Hits,
  error: PortalFailed,
  ...FRESH,
}) {}
