import { Array as Arr, Option, pipe, String as Str } from "effect";

/** @hime5 kikite.transcripts.transcripts */
export type Transcripts = Readonly<{ finals: readonly string[]; interim: string }>;

/** @hime5 kikite.transcripts.first-alternative */
const FIRST_ALTERNATIVE = 0;

/** @hime5 kikite.transcripts.space-between-wide */
const SPACE_BETWEEN_WIDE = /(?<=[^\p{ASCII}])\s+(?=[^\p{ASCII}])/gu;

const tidy = (text: string): string => pipe(text, Str.replaceAll(SPACE_BETWEEN_WIDE, ""), Str.trim);

const textOf = (result: SpeechRecognitionResult): string =>
  pipe(
    Option.fromUndefinedOr(result[FIRST_ALTERNATIVE]),
    Option.match({ onNone: () => "", onSome: (alternative) => tidy(alternative.transcript) }),
  );

const resultsOf = (event: SpeechRecognitionEvent): readonly SpeechRecognitionResult[] =>
  Arr.makeBy(event.results.length - event.resultIndex, (offset) =>
    event.results.item(event.resultIndex + offset),
  );

export const transcriptsOf = (event: SpeechRecognitionEvent): Transcripts => {
  const results = resultsOf(event);
  return {
    finals: pipe(
      results,
      Arr.filter((result) => result.isFinal),
      Arr.map(textOf),
    ),
    interim: pipe(
      results,
      Arr.filter((result) => !result.isFinal),
      Arr.map(textOf),
      Arr.join(""),
    ),
  };
};
