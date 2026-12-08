import { Effect, Option } from "effect";
import type { AtomRegistry } from "effect/reactivity";

import {
  answerDraftAtom,
  listeningAtom,
  recognitionAtom,
  touch,
} from "#/shared/interview/index.ts";
import type { Listening } from "#/shared/interview/index.ts";
import type { Recognition } from "#/shared/lib/recognition.ts";
import { read, write } from "#/shared/lib/registry.ts";

type Registered<Value> = Effect.Effect<Value, never, AtomRegistry.AtomRegistry>;

/** @hime5 kikite.typing.listening */
const LISTENING: Listening = { status: "listening" };

/** @hime5 kikite.typing.typing */
const TYPING: Listening = { status: "typing" };

const switchMic = (recognition: Recognition, text: string): Registered<void> => {
  if (text === "") {
    recognition.unmute();
    return write(listeningAtom, LISTENING);
  }
  recognition.mute();
  return write(listeningAtom, TYPING);
};

const needsSwitch = (text: string, status: Listening["status"]): boolean =>
  (text === "" && status === "typing") || (text !== "" && status === "listening");

/** @internal */
export const typing = Effect.fn("kikite.typing")(function* typing(text: string) {
  yield* write(answerDraftAtom, text);
  yield* touch();
  const recognition = yield* read(recognitionAtom);
  const { status } = yield* read(listeningAtom);
  if (Option.isSome(recognition) && needsSwitch(text, status)) {
    yield* switchMic(recognition.value, text);
  }
});
