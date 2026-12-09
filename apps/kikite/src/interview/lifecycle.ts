import { Clock, Effect, Option } from "effect";
import { SecureRandom } from "effect/crypto";

import { listen } from "#/recognition.ts";
import { write } from "#/registry.ts";

import {
  answerDraftAtom,
  askingAtom,
  entriesAtom,
  freshHeard,
  heardAtom,
  hearingAtom,
  interimAtom,
  leadsAtom,
  listeningAtom,
  nudgeAtom,
  progressAtom,
  recognitionAtom,
  recordingAtom,
  researchingAtom,
  savingAtom,
  staleAtom,
  summaryAtom,
} from "./atoms.ts";
import type { Listening } from "./atoms.ts";

/** @hime5 kikite.lifecycle.listeners */
export type Listeners = Readonly<{
  answer: (text: string) => void;
  interim: (text: string) => void;
  failed: (message: string) => void;
  sound: (hearing: boolean) => void;
}>;

/** @hime5 kikite.lifecycle.unsupported */
const UNSUPPORTED: Listening = { status: "unsupported" };

/** @hime5 kikite.lifecycle.listening */
const LISTENING: Listening = { status: "listening" };

/** @hime5 kikite.lifecycle.idle */
const IDLE = { status: "idle" } as const;

/**
 * @hime5 kikite.lifecycle.reset
 * @internal
 */
export const reset = Effect.gen(function* reset() {
  const now = yield* Clock.currentTimeMillis;
  const random = yield* SecureRandom.SecureRandom;
  const id = yield* random.uuidV4();
  yield* Effect.all(
    [
      write(entriesAtom, []),
      write(summaryAtom, { status: "empty" }),
      write(interimAtom, ""),
      write(answerDraftAtom, ""),
      write(askingAtom, IDLE),
      write(heardAtom, freshHeard(now)),
      write(progressAtom, []),
      write(nudgeAtom, Option.none()),
      write(staleAtom, false),
      write(recordingAtom, { id, startedAt: now }),
      write(savingAtom, { status: "idle" }),
      write(leadsAtom, []),
      write(researchingAtom, IDLE),
    ],
    { concurrency: 1 },
  );
});

/**
 * @hime5 kikite.lifecycle.release
 * @internal
 */
export const release = Effect.all(
  [
    write(listeningAtom, { status: "off" }),
    write(recognitionAtom, Option.none()),
    write(askingAtom, IDLE),
    write(hearingAtom, false),
  ],
  { concurrency: 1 },
);

/** @internal */
export const startListening = Effect.fn("kikite.startListening")(function* startListening(
  listeners: Listeners,
) {
  const recognition = yield* listen({
    onFinal: listeners.answer,
    onInterim: listeners.interim,
    onFailed: listeners.failed,
    onSound: listeners.sound,
  });
  yield* write(recognitionAtom, recognition);
  yield* write(
    listeningAtom,
    Option.match(recognition, { onNone: () => UNSUPPORTED, onSome: () => LISTENING }),
  );
});
