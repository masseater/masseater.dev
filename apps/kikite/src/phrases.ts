import { Array as Arr, Option, pipe, String as Str } from "effect";

/** @hime5 kikite.phrases.segmenter */
const segmenter = new Intl.Segmenter("ja", { granularity: "word" });

/** @hime5 kikite.phrases.zero-width-space */
const ZERO_WIDTH_SPACE = 8203;

/** @hime5 kikite.phrases.break-opportunity */
const BREAK_OPPORTUNITY = String.fromCodePoint(ZERO_WIDTH_SPACE);

/** @hime5 kikite.phrases.trailing */
const TRAILING = /^[\p{Script=Hiragana}\p{P}ー]/u;

/** @hime5 kikite.phrases.hiragana-word */
const HIRAGANA_WORD = /^\p{Script=Hiragana}{2,}$/u;

/** @hime5 kikite.phrases.after-particle */
const AFTER_PARTICLE = /[をにはがのかもへ、。！？」』）]$/u;

/** @hime5 kikite.phrases.auxiliary */
const AUXILIARY = /^(?:で[すしさ]|だ[っろ]|ま[すせし])/u;

/** @hime5 kikite.phrases.opening */
const OPENING = /^[「『（(]/u;

/** @hime5 kikite.phrases.opened */
const OPENED = /[「『（(]$/u;

/** @hime5 kikite.phrases.previous */
const PREVIOUS = 1;

const wordAfterParticle = (segment: string, previous: string): boolean =>
  HIRAGANA_WORD.test(segment) && AFTER_PARTICLE.test(previous) && !AUXILIARY.test(segment);

const startsPhrase = (segment: string, previous: string): boolean => {
  if (OPENED.test(previous)) {
    return false;
  }
  if (OPENING.test(segment) || !TRAILING.test(segment)) {
    return true;
  }
  return wordAfterParticle(segment, previous);
};

const withBreak =
  (segments: readonly string[]) =>
  (segment: string, index: number): string => {
    const previous = Option.getOrElse(Arr.get(segments, index - PREVIOUS), () => "");
    if (startsPhrase(segment, previous)) {
      return `${BREAK_OPPORTUNITY}${segment}`;
    }
    return segment;
  };

const stripLeadingBreak = (value: string): string => {
  if (Str.startsWith(BREAK_OPPORTUNITY)(value)) {
    return Str.slice(BREAK_OPPORTUNITY.length)(value);
  }
  return value;
};

export const phrased = (text: string): string => {
  const segments = pipe(
    Arr.fromIterable(segmenter.segment(text)),
    Arr.map((part) => part.segment),
  );
  return pipe(segments, Arr.map(withBreak(segments)), Arr.join(""), stripLeadingBreak);
};
