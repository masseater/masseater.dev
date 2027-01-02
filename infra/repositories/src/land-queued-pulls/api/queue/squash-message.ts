import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 repositories.squash-message.trailer */
const TRAILER = /^[A-Za-z][A-Za-z-]*: \S/u;

/** @hime5 repositories.squash-message.sole-paragraph */
const SOLE_PARAGRAPH = 1;

/** @hime5 repositories.squash-message.trailer-blocks */
const TRAILER_BLOCKS = 1;

/** @hime5 repositories.squash-message.sole-message */
const SOLE_MESSAGE = 1;

/** @hime5 repositories.squash-message.subject-lines */
const SUBJECT_LINES = 1;

/** @hime5 repositories.squash-message.paragraph-break */
const PARAGRAPH_BREAK = "\n\n";

/** @hime5 repositories.squash-message.parted */
type Parted = Readonly<{ text: string; trailers: readonly string[] }>;

const bodyOf = (message: string): string =>
  pipe(message, Str.split("\n"), Arr.drop(SUBJECT_LINES), Arr.join("\n"), Str.trim);

const isTrailerBlock = (paragraph: string): boolean =>
  pipe(
    Str.split(paragraph, "\n"),
    Arr.every((line) => TRAILER.test(line)),
  );

const partedOf = (message: string): Parted => {
  const paragraphs = pipe(Str.trim(message), Str.split(PARAGRAPH_BREAK), Arr.map(Str.trim));
  return Option.match(Arr.last(paragraphs), {
    onNone: () => ({ text: "", trailers: [] }),
    onSome: (last) => {
      if (paragraphs.length === SOLE_PARAGRAPH || !isTrailerBlock(last)) {
        return { text: Arr.join(paragraphs, PARAGRAPH_BREAK), trailers: [] };
      }
      return {
        text: pipe(paragraphs, Arr.dropRight(TRAILER_BLOCKS), Arr.join(PARAGRAPH_BREAK)),
        trailers: Str.split(last, "\n"),
      };
    },
  });
};

const joined = (messages: readonly string[]): string => {
  const parted = pipe(messages, Arr.map(partedOf));
  const trailers = pipe(
    parted,
    Arr.flatMap(({ trailers: found }) => found),
    Arr.dedupe,
  );
  return pipe(
    [
      ...pipe(
        parted,
        Arr.map(({ text }) => text),
      ),
      Arr.join(trailers, "\n"),
    ],
    Arr.filter(Str.isNonEmpty),
    Arr.join(PARAGRAPH_BREAK),
  );
};

export const squashBody = (messages: readonly string[]): string => {
  if (messages.length === SOLE_MESSAGE) {
    return pipe(Arr.head(messages), Option.match({ onNone: () => "", onSome: bodyOf }));
  }
  return joined(messages);
};
