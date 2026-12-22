import { ownerAccess, queryService } from "@r_masseater/plover";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Decks } from "#/slide/slides.ts";

/** @hime5 portal.read-decks.most-decks */
const MOST_DECKS = 1000;

/** @stability experimental */
export class ReadDecks extends queryService<ReadDecks>()({
  access: ownerAccess(),
  success: Decks,
  maxItems: MOST_DECKS,
  error: PortalFailed,
  ...FRESH,
}) {}
