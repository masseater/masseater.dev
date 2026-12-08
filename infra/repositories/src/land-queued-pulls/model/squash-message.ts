import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 repositories.squash-message.trailer */
const TRAILER = /^[A-Za-z][A-Za-z-]*: \S/u;

/** @hime5 repositories.squash-message.single */
const SINGLE = 1;

/** @hime5 repositories.squash-message.subject-lines */
const SUBJECT_LINES = 1;

/** @hime5 repositories.squash-message.blank-run */
const BLANK_RUN = /\n{3,}/gu;

/** @hime5 repositories.squash-message.paragraph-break */
const PARAGRAPH_BREAK = "\n\n";

const bodyOf = (message: string): string =>
  pipe(message, Str.split("\n"), Arr.drop(SUBJECT_LINES), Arr.join("\n"), Str.trim);

const withoutRepeatedTrailers = (lines: readonly string[]): readonly string[] =>
  pipe(
    lines,
    Arr.filter((line, index) => !TRAILER.test(line) || lines.indexOf(line) === index),
  );

const joined = (messages: readonly string[]): string =>
  pipe(
    messages,
    Arr.map(Str.trim),
    Arr.join(PARAGRAPH_BREAK),
    Str.split("\n"),
    withoutRepeatedTrailers,
    Arr.join("\n"),
    Str.replaceAll(BLANK_RUN, PARAGRAPH_BREAK),
  );

export const squashBody = (messages: readonly string[]): string => {
  if (messages.length === SINGLE) {
    return pipe(Arr.head(messages), Option.match({ onNone: () => "", onSome: bodyOf }));
  }
  return joined(messages);
};
