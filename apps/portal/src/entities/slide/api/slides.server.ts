import { Decks, Hits } from "#/entities/slide/model/slides.ts";
import { jsonBody, personal, rpcBody, served } from "#/shared/api/index.server.ts";

import { ReadDecks } from "./read-decks.ts";
import { SearchSlides } from "./search-slides.ts";

const HIT_LIMIT = 20;

/** @stability experimental */
export const ReadDecksLive = ReadDecks.toLayer(
  served(() => jsonBody({ schema: Decks, call: personal("/decks/decks.json") })),
);

/** @stability experimental */
export const SearchSlidesLive = SearchSlides.toLayer(
  served(({ keyword }: Readonly<{ keyword: string }>) =>
    rpcBody({ schema: Hits, call: ({ SLIDES }) => SLIDES.search(keyword, HIT_LIMIT) }),
  ),
);
