import { Query } from "@effect/ui";

import { Decks } from "#/entities/slide/model/slides.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadDecks extends Query.Service<ReadDecks>()("slide/ReadDecks", {
  success: Decks,
  error: PortalFailed,
  ...FRESH,
}) {}
