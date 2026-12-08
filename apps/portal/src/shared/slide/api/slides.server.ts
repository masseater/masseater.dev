import { jsonBody, personal, rpcBody, served } from "#/shared/api/index.server.ts";
import { Decks, Hits } from "#/shared/slide/model/slides.ts";

import { ReadDecks } from "./read-decks.ts";
import { SearchSlides } from "./search-slides.ts";

/** @hime5 portal.slides.server.hit-limit */
const HIT_LIMIT = 20;

/** @hime5 portal.slides.server.read-decks-live @stability experimental */
export const ReadDecksLive = ReadDecks.toLayer(
  served(() => jsonBody({ schema: Decks, call: personal("/decks/decks.json") })),
);

/** @hime5 portal.slides.server.search-slides-live @stability experimental */
export const SearchSlidesLive = SearchSlides.toLayer(
  served(({ keyword }: Readonly<{ keyword: string }>) =>
    rpcBody({ schema: Hits, call: ({ SLIDES }) => SLIDES.search(keyword, HIT_LIMIT) }),
  ),
);
