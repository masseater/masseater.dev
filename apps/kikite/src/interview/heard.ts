import { Array as Arr, Clock, Effect, Option } from "effect";

import { QuestionRating } from "#/api/index.ts";
import { parseDraft } from "#/interview/draft.ts";
import { isFiller } from "#/interview/filler.ts";
import { modify, read, write } from "#/registry.ts";

import {
  askingAtom,
  entriesAtom,
  heardAtom,
  hearingAtom,
  interimAtom,
  listeningAtom,
  nudgeAtom,
  staleAtom,
} from "./atoms.ts";
import type { Asking, Entry, Input } from "./atoms.ts";

/** @hime5 kikite.heard.one */
const ONE = 1;

/** @internal */
export const touch = Effect.fn("kikite.touch")(function* touch() {
  const now = yield* Clock.currentTimeMillis;
  yield* modify(heardAtom, (heard) => ({ ...heard, lastActivityAt: now }));
  yield* write(staleAtom, false);
});

const nudgeAnswered = Effect.fn("kikite.nudgeAnswered")(function* nudgeAnswered(at: number) {
  const nudge = yield* read(nudgeAtom);
  yield* write(nudgeAtom, Option.none());
  if (Option.isSome(nudge)) {
    yield* modify(entriesAtom, (entries) => {
      const entry: Entry = {
        kind: "question",
        id: entries.length,
        at,
        strategy: Option.none(),
        reason: "",
        question: nudge.value.text,
        rating: QuestionRating.enums.unrated,
      };
      return Arr.append(entries, entry);
    });
  }
});

/** @internal */
export const heardSpeech = Effect.fn("kikite.heardSpeech")(function* heardSpeech(
  text: string,
  by: Input,
) {
  yield* write(interimAtom, "");
  yield* touch();
  if (isFiller(text)) {
    return;
  }
  const now = yield* Clock.currentTimeMillis;
  yield* nudgeAnswered(now);
  yield* modify(entriesAtom, (entries) => {
    const entry: Entry = { kind: "speech", id: entries.length, at: now, text, by };
    return Arr.append(entries, entry);
  });
  yield* modify(heardAtom, (heard) => ({ ...heard, spokeSinceQuestion: true }));
});

const withdrawable = (asking: Asking): boolean =>
  asking.status === "drafting" && parseDraft(asking.text).question === "";

/** @internal */
export const heardInterim = Effect.fn("kikite.heardInterim")(function* heardInterim(
  text: string,
  cancelDrafting: Effect.Effect<void>,
) {
  yield* write(interimAtom, text);
  if (text === "") {
    return;
  }
  yield* touch();
  if (isFiller(text)) {
    return;
  }
  const asking = yield* read(askingAtom);
  if (withdrawable(asking)) {
    yield* cancelDrafting;
    yield* modify(heardAtom, (heard) => ({ ...heard, withdrawn: heard.withdrawn + ONE }));
  }
});

/** @internal */
export const heardFailure = Effect.fn("kikite.heardFailure")(function* heardFailure(
  message: string,
) {
  yield* write(listeningAtom, { status: "failed", message });
});

/** @internal */
export const heardSound = Effect.fn("kikite.heardSound")(function* heardSound(hearing: boolean) {
  yield* write(hearingAtom, hearing);
});
