import { Array as Arr, Clock, Duration, Effect, Option, pipe } from "effect";

import {
  answerDraftAtom,
  askingAtom,
  entriesAtom,
  heardAtom,
  hearingAtom,
  interimAtom,
  listeningAtom,
} from "#/interview/index.ts";
import type { Asking, Entry, Heard, Listening } from "#/interview/index.ts";
import { read } from "#/registry.ts";

/** @hime5 kikite.due.snapshot */
export type Snapshot = Readonly<{
  now: number;
  heard: Heard;
  entries: readonly Entry[];
  interim: string;
  typing: string;
  hearing: boolean;
  listening: Listening;
  asking: Asking;
}>;

/** @hime5 kikite.due.due-state */
export type Due = Readonly<{ ask: boolean; summarize: boolean; nudge: number; stale: boolean }>;

/** @hime5 kikite.due.silence-seconds */
const SILENCE_SECONDS = 2.5;

/** @hime5 kikite.due.summary-seconds */
const SUMMARY_SECONDS = 8;

/** @hime5 kikite.due.stale-seconds */
const STALE_SECONDS = 15;

/** @hime5 kikite.due.first-nudge-seconds */
const FIRST_NUDGE_SECONDS = 10;

/** @hime5 kikite.due.second-nudge-seconds */
const SECOND_NUDGE_SECONDS = 30;

/** @hime5 kikite.due.nudge-seconds */
const NUDGE_SECONDS = [SECOND_NUDGE_SECONDS, FIRST_NUDGE_SECONDS] as const;

/** @hime5 kikite.due.no-nudge */
const NO_NUDGE = 0;

const elapsed = (now: number, since: number, seconds: number): boolean =>
  Duration.isGreaterThanOrEqualTo(Duration.millis(now - since), Duration.seconds(seconds));

const quiet = ({ interim, typing, asking }: Snapshot): boolean =>
  interim === "" && typing === "" && asking.status !== "drafting";

const spoke = (entries: readonly Entry[]): boolean =>
  pipe(
    entries,
    Arr.some((entry) => entry.kind === "speech"),
  );

const nudgeLevel = (snapshot: Snapshot): number => {
  if (spoke(snapshot.entries) || !quiet(snapshot) || snapshot.listening.status === "paused") {
    return NO_NUDGE;
  }
  return pipe(
    NUDGE_SECONDS,
    Arr.findFirstIndex((seconds) => elapsed(snapshot.now, snapshot.heard.lastActivityAt, seconds)),
    Option.match({
      onNone: () => NO_NUDGE,
      onSome: (index) => NUDGE_SECONDS.length - index,
    }),
  );
};

const unanswered = ({ heard, interim, typing, hearing }: Snapshot): boolean =>
  !heard.spokeSinceQuestion && interim === "" && typing === "" && !hearing;

const staleAt = (snapshot: Snapshot): boolean =>
  pipe(
    Arr.last(snapshot.entries),
    Option.filter((entry) => entry.kind === "question"),
    Option.exists(
      (entry) => unanswered(snapshot) && elapsed(snapshot.now, entry.at, STALE_SECONDS),
    ),
  );

const askDue = (snapshot: Snapshot): boolean =>
  snapshot.heard.spokeSinceQuestion &&
  quiet(snapshot) &&
  elapsed(snapshot.now, snapshot.heard.lastActivityAt, SILENCE_SECONDS);

/** @internal */
export const dueAt = (snapshot: Snapshot): Due => ({
  ask: askDue(snapshot),
  summarize:
    askDue(snapshot) || elapsed(snapshot.now, snapshot.heard.lastSummaryAt, SUMMARY_SECONDS),
  nudge: nudgeLevel(snapshot),
  stale: staleAt(snapshot),
});

/**
 * @hime5 kikite.due.due
 * @internal
 */
export const due = Effect.gen(function* due() {
  const snapshot: Snapshot = {
    now: yield* Clock.currentTimeMillis,
    heard: yield* read(heardAtom),
    entries: yield* read(entriesAtom),
    interim: yield* read(interimAtom),
    typing: yield* read(answerDraftAtom),
    hearing: yield* read(hearingAtom),
    listening: yield* read(listeningAtom),
    asking: yield* read(askingAtom),
  };
  return dueAt(snapshot);
});
