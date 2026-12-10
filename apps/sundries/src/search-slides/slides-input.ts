import { Schema } from "effect";

/** @hime5 sundries.slides-input.default-slide-limit */
export const DEFAULT_SLIDE_LIMIT = 8;

/** @hime5 sundries.slides-input.max-slide-limit */
const MAX_SLIDE_LIMIT = 20;

/** @hime5 sundries.slides-input.min-slide-limit */
const MIN_SLIDE_LIMIT = 1;

/** @hime5 sundries.slides-input.vector-id-bytes */
const VECTOR_ID_BYTES = 64;

/** @hime5 sundries.slides-input.page-suffix-bytes */
const PAGE_SUFFIX_BYTES = 8;

/** @hime5 sundries.slides-input.max-deck-bytes */
const MAX_DECK_BYTES = VECTOR_ID_BYTES - PAGE_SUFFIX_BYTES;

/** @hime5 sundries.slides-input.encoder */
const encoder = new TextEncoder();

/** @hime5 sundries.slides-input.fits-in-vector-id */
const FitsInVectorId = Schema.makeFilter(
  (name: string) =>
    encoder.encode(name).length <= MAX_DECK_BYTES ||
    `must be at most ${String(MAX_DECK_BYTES)} bytes, the room a slide id leaves for the deck name`,
);

/** @hime5 sundries.search-slides.slides-input.deck */
const Deck = Schema.NonEmptyString.check(FitsInVectorId).annotate({
  description: "Such as gisou-ukeoi, from search_slides",
});

/** @hime5 sundries.slides-input.limit-range */
const LimitRange = Schema.isBetween({ minimum: MIN_SLIDE_LIMIT, maximum: MAX_SLIDE_LIMIT });

/** @hime5 sundries.search-slides.slides-input.limit */
const Limit = Schema.Int.check(LimitRange).annotate({
  description: `Default ${DEFAULT_SLIDE_LIMIT}`,
});

/** @hime5 sundries.search-slides.slides-input.deck-filter */
const DeckFilter = Deck.annotate({ description: "Search only this deck" });

/** @hime5 sundries.search-slides.slides-input.slide-search-input */
export const SlideSearchInput = Schema.Struct({
  query: Schema.NonEmptyString,
  limit: Schema.optionalKey(Limit),
  deck: Schema.optionalKey(DeckFilter),
});

/** @hime5 sundries.search-slides.slides-input.deck-input */
export const DeckInput = Schema.Struct({ deck: Deck });
