import { Schema } from "effect";

export const DEFAULT_SLIDE_LIMIT = 8;
const MAX_SLIDE_LIMIT = 20;
const MIN_SLIDE_LIMIT = 1;

const VECTOR_ID_BYTES = 64;
const PAGE_SUFFIX_BYTES = 8;
const MAX_DECK_BYTES = VECTOR_ID_BYTES - PAGE_SUFFIX_BYTES;

const encoder = new TextEncoder();

const FitsInVectorId = Schema.makeFilter(
  (name: string) =>
    encoder.encode(name).length <= MAX_DECK_BYTES ||
    `must be at most ${String(MAX_DECK_BYTES)} bytes, the room a slide id leaves for the deck name`,
);

const Deck = Schema.NonEmptyString.check(FitsInVectorId).annotate({
  description: "Such as gisou-ukeoi, from search_slides",
});

const LimitRange = Schema.isBetween({ minimum: MIN_SLIDE_LIMIT, maximum: MAX_SLIDE_LIMIT });

const Limit = Schema.Int.check(LimitRange).annotate({
  description: `Default ${DEFAULT_SLIDE_LIMIT}`,
});

const DeckFilter = Deck.annotate({ description: "Search only this deck" });

export const SlideSearchInput = Schema.Struct({
  query: Schema.NonEmptyString,
  limit: Schema.optionalKey(Limit),
  deck: Schema.optionalKey(DeckFilter),
});

export const DeckInput = Schema.Struct({ deck: Deck });
