import { Access, Query } from "@masseater.dev/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Decks } from "#/slide/slides.ts";

/** @hime5 portal.read-decks.most-decks */
const MOST_DECKS = 1000;

/** @stability experimental */
export class ReadDecks extends Query.Service<ReadDecks>()({
  access: Access.owner,
  success: Decks,
  maxItems: MOST_DECKS,
  error: PortalFailed,
  ...FRESH,
}) {}
