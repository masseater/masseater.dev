import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

import { PERSONAL_ORIGIN } from "#/config/index.ts";

/** @hime5 portal.slide.slides.deck */
const Deck = Schema.Struct({
  file: Schema.String,
  title: Schema.String,
  tags: Schema.Array(Schema.String),
  createdAt: Schema.String,
  updatedAt: Schema.String,
});

/** @hime5 portal.slide.slides.decks */
export const Decks = Schema.Array(Deck);

/** @hime5 portal.slide.slides.hit */
const Hit = Schema.Struct({
  deck: Schema.String,
  title: Schema.String,
  page: Schema.Int,
  pages: Schema.Int,
  text: Schema.String,
  url: Schema.String,
  score: Schema.Finite,
});

/** @hime5 portal.slide.slides.hits */
export const Hits = Schema.Array(Hit);

export type DeckValue = typeof Deck.Type;

export type HitValue = typeof Hit.Type;

/** @hime5 portal.slides.excerpt */
const EXCERPT = 160;

/** @hime5 portal.slides.start */
const START = 0;

export const deckUrl = (file: string): string => `${PERSONAL_ORIGIN}/decks/${file}.html`;

export const pdfUrl = (file: string): string => `${PERSONAL_ORIGIN}/decks/${file}.pdf`;

export const pageUrl = ({ deck, page }: Readonly<{ deck: string; page: number }>): string =>
  `${deckUrl(deck)}#${String(page)}`;

export const tagsOf = (decks: readonly DeckValue[]): readonly string[] =>
  pipe(
    decks,
    Arr.flatMap((deck) => deck.tags),
    Arr.dedupe,
  );

export const withTag =
  (tag: Option.Option<string>) =>
  (decks: readonly DeckValue[]): readonly DeckValue[] =>
    Option.match(tag, {
      onNone: () => decks,
      onSome: (wanted) =>
        pipe(
          decks,
          Arr.filter((deck) => Arr.contains(deck.tags, wanted)),
        ),
    });

export const excerpt = (text: string): string => {
  const flat = Str.replaceAll("\n", " ")(text);
  return pipe(
    Option.liftPredicate(flat, (line) => line.length > EXCERPT),
    Option.match({ onNone: () => flat, onSome: (line) => `${Str.slice(START, EXCERPT)(line)}…` }),
  );
};
