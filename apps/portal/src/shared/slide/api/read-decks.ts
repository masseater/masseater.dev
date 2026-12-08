import { Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { Decks } from "#/shared/slide/model/slides.ts";

/** @stability experimental */
export class ReadDecks extends Query.Service<ReadDecks>()({
  success: Decks,
  error: PortalFailed,
  ...FRESH,
}) {}
