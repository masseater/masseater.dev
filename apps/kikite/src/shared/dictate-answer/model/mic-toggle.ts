import { useAtomSet } from "@effect/atom-react";
import { Effect, Option } from "effect";
import { Atom } from "effect/reactivity";
import { useCallback } from "react";

import { hearingAtom, listeningAtom, recognitionAtom, touch } from "#/shared/interview/index.ts";
import type { Recognition } from "#/shared/lib/recognition.ts";
import { read, write } from "#/shared/lib/registry.ts";

const pause = Effect.fn("kikite.pauseMic")(function* pause(recognition: Recognition) {
  recognition.mute();
  yield* write(hearingAtom, false);
  yield* write(listeningAtom, { status: "paused" });
});

const resume = Effect.fn("kikite.resumeMic")(function* resume(recognition: Recognition) {
  recognition.unmute();
  yield* write(listeningAtom, { status: "listening" });
  yield* touch();
});

const toggleMic = Effect.fn("kikite.toggleMic")(function* toggleMic() {
  const recognition = yield* read(recognitionAtom);
  const { status } = yield* read(listeningAtom);
  if (Option.isNone(recognition)) {
    return;
  }
  if (status === "listening") {
    yield* pause(recognition.value);
  }
  if (status === "paused") {
    yield* resume(recognition.value);
  }
});

/** @hime5 kikite.mic-toggle.toggle-mic-atom */
const toggleMicAtom = Atom.fn(() => toggleMic());

export const useToggleMic = (): (() => void) => {
  const toggle = useAtomSet(toggleMicAtom);
  return useCallback(() => {
    toggle();
  }, [toggle]);
};
