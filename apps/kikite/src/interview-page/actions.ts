import { Effect } from "effect";

import { SpeechInput } from "#/api/index.ts";
import { ask, nudge, summarize, wrapUp, wrapUpIfAsked } from "#/ask-question/index.ts";
import { typing } from "#/dictate-answer/index.ts";
import { heardFailure, heardInterim, heardSound, heardSpeech } from "#/interview/index.ts";
import { runners } from "#/runners.ts";

import { assistWith } from "./assist.ts";

/** @hime5 kikite.actions.actions */
export type Actions = Readonly<{
  wrapUp: () => void;
  answer: (text: string) => void;
  typed: (text: string) => void;
  typing: (text: string) => void;
  ask: () => void;
  summarize: () => void;
  nudge: (level: number) => void;
  interim: (text: string) => void;
  failed: (message: string) => void;
  sound: (hearing: boolean) => void;
}>;

const typedAnswer = Effect.fn("kikite.typedAnswer")(function* typedAnswer(text: string) {
  yield* heardSpeech(text, SpeechInput.enums.typed);
  yield* typing("");
});

/**
 * @hime5 kikite.actions.actions-for
 * @internal
 */
export const actionsFor = Effect.gen(function* actionsFor() {
  const run = yield* runners;
  const asked = Effect.andThen(ask(), wrapUpIfAsked());
  const askNow = (): void => {
    run.asking(asked, { onlyIfMissing: true });
  };
  const cancelDrafting = Effect.sync(() => {
    run.asking(Effect.void);
  });
  const assist = assistWith(run);
  const actions: Actions = {
    wrapUp: () => {
      run.asking(wrapUp());
    },
    ask: askNow,
    summarize: () => {
      run.summarizing(Effect.andThen(summarize(), assist), { onlyIfMissing: true });
    },
    nudge: (level) => {
      run.events(nudge(level));
    },
    answer: (text) => {
      run.events(heardSpeech(text, SpeechInput.enums.voice));
    },
    typed: (text) => {
      run.events(Effect.tap(typedAnswer(text), Effect.sync(askNow)));
    },
    typing: (text) => {
      run.events(typing(text));
    },
    interim: (text) => {
      run.events(heardInterim(text, cancelDrafting));
    },
    failed: (message) => {
      run.events(heardFailure(message));
    },
    sound: (hearing) => {
      run.events(heardSound(hearing));
    },
  };
  return actions;
});
