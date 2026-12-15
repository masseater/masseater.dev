import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Decks } from "#/slide/slides.ts";

/** @stability experimental */
export class ReadDecks extends Query.Service<ReadDecks>()({
  access: Access.owner,
  success: Decks,
  error: PortalFailed,
  ...FRESH,
}) {}
