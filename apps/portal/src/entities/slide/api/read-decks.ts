import { Query } from "@masseater.dev/plover";

import { Decks } from "#/entities/slide/model/slides.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadDecks extends Query.Service<ReadDecks>()({
  success: Decks,
  error: PortalFailed,
  ...FRESH,
}) {}
