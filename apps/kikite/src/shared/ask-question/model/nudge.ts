import { Effect, Option } from "effect";

import { nudgeAtom, previousThemeAtom } from "#/shared/interview/index.ts";
import type { Nudge } from "#/shared/interview/index.ts";
import { read, write } from "#/shared/lib/registry.ts";

/** @hime5 kikite.nudge.first */
const FIRST = 1;

/** @hime5 kikite.nudge.first-time */
const FIRST_TIME = "さっきまで、何をしていましたか？";

/** @hime5 kikite.nudge.smaller */
const SMALLER = "今日は何時に起きましたか？";

const textFor = (level: number, previous: Option.Option<string>): string => {
  if (level > FIRST) {
    return SMALLER;
  }
  return Option.match(previous, {
    onNone: () => FIRST_TIME,
    onSome: (theme) => `前に話していた「${theme}」は、その後どうですか？`,
  });
};

/** @hime5 kikite.nudge.none */
const NONE = 0;

const levelOf = (shown: Option.Option<Nudge>): number =>
  Option.match(shown, { onNone: () => NONE, onSome: (current) => current.level });

/** @internal */
export const nudge = Effect.fn("kikite.nudge")(function* nudge(level: number) {
  const shown = yield* read(nudgeAtom);
  if (level <= levelOf(shown)) {
    return;
  }
  const previous = yield* read(previousThemeAtom);
  const next: Nudge = { level, text: textFor(level, previous) };
  yield* write(nudgeAtom, Option.some(next));
});
