import { Option } from "effect";
import { Atom } from "effect/reactivity";

import type {
  InterviewLead,
  InterviewSummary,
  RecordedEntry,
  RecordedProgress,
} from "#/api/index.ts";
import type { Recognition } from "#/recognition.ts";

import { storedPrevious } from "./memory.ts";

/** @hime5 kikite.atoms.entry */
export type Entry = RecordedEntry;

export type Rating = Extract<Entry, { kind: "question" }>["rating"];

export type Input = Extract<Entry, { kind: "speech" }>["by"];

/** @hime5 kikite.atoms.progress */
export type Progress = RecordedProgress;

/** @hime5 kikite.atoms.lead */
export type Lead = InterviewLead;

/** @hime5 kikite.atoms.researching */
export type Researching =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "running" }>
  | Readonly<{ status: "failed"; message: string }>;

/** @hime5 kikite.atoms.asking */
export type Asking =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "drafting"; text: string }>
  | Readonly<{ status: "failed"; message: string }>;

/** @hime5 kikite.atoms.summary-state */
export type SummaryState =
  | Readonly<{ status: "empty" }>
  | Readonly<{ status: "updating"; summary: Option.Option<InterviewSummary> }>
  | Readonly<{ status: "ready"; summary: Option.Option<InterviewSummary> }>
  | Readonly<{ status: "failed"; summary: Option.Option<InterviewSummary>; message: string }>;

/** @hime5 kikite.atoms.listening */
export type Listening =
  | Readonly<{ status: "off" }>
  | Readonly<{ status: "listening" }>
  | Readonly<{ status: "paused" }>
  | Readonly<{ status: "typing" }>
  | Readonly<{ status: "unsupported" }>
  | Readonly<{ status: "failed"; message: string }>;

/** @hime5 kikite.atoms.phase */
export type Phase = Readonly<{ status: "interview" }> | Readonly<{ status: "report" }>;

/** @hime5 kikite.atoms.panel */
export type Panel = "points" | "open" | "leads" | "transcript";

/** @hime5 kikite.atoms.saving */
export type Saving =
  | Readonly<{ status: "idle" }>
  | Readonly<{ status: "saving" }>
  | Readonly<{ status: "saved" }>
  | Readonly<{ status: "failed"; message: string }>;

/** @hime5 kikite.atoms.recording */
export type Recording = Readonly<{ id: string; startedAt: number }>;

/** @hime5 kikite.atoms.nudge */
export type Nudge = Readonly<{ level: number; text: string }>;

/** @hime5 kikite.atoms.heard */
export type Heard = Readonly<{
  lastActivityAt: number;
  spokeSinceQuestion: boolean;
  lastSummaryAt: number;
  summarizedThrough: number;
  correctedThrough: number;
  researchedFor: string;
  withdrawn: number;
}>;

/** @hime5 kikite.atoms.nothing-summarized */
const NOTHING_SUMMARIZED = -1;

/** @hime5 kikite.atoms.never */
const NEVER = 0;

/** @internal */
export const freshHeard = (now: number): Heard => ({
  lastActivityAt: now,
  spokeSinceQuestion: false,
  lastSummaryAt: now,
  summarizedThrough: NOTHING_SUMMARIZED,
  correctedThrough: NOTHING_SUMMARIZED,
  researchedFor: "",
  withdrawn: 0,
});

const keep = <Value>(initial: Value): Atom.Writable<Value> => Atom.keepAlive(Atom.make(initial));

/**
 * @hime5 kikite.atoms.phase-atom
 * @internal
 */
export const phaseAtom = keep<Phase>({ status: "interview" });
/**
 * @hime5 kikite.atoms.entries-atom
 * @internal
 */
export const entriesAtom = keep<readonly Entry[]>([]);
/**
 * @hime5 kikite.atoms.interim-atom
 * @internal
 */
export const interimAtom = keep("");
/**
 * @hime5 kikite.atoms.hearing-atom
 * @internal
 */
export const hearingAtom = keep(false);
/**
 * @hime5 kikite.atoms.asking-atom
 * @internal
 */
export const askingAtom = keep<Asking>({ status: "idle" });
/**
 * @hime5 kikite.atoms.summary-atom
 * @internal
 */
export const summaryAtom = keep<SummaryState>({ status: "empty" });
/**
 * @hime5 kikite.atoms.listening-atom
 * @internal
 */
export const listeningAtom = keep<Listening>({ status: "off" });
/**
 * @hime5 kikite.atoms.heard-atom
 * @internal
 */
export const heardAtom = keep<Heard>(freshHeard(NEVER));
/**
 * @hime5 kikite.atoms.recognition-atom
 * @internal
 */
export const recognitionAtom = keep<Option.Option<Recognition>>(Option.none());
/**
 * @hime5 kikite.atoms.answer-draft-atom
 * @internal
 */
export const answerDraftAtom = keep("");
/**
 * @hime5 kikite.atoms.progress-atom
 * @internal
 */
export const progressAtom = keep<readonly Progress[]>([]);
/**
 * @hime5 kikite.atoms.nudge-atom
 * @internal
 */
export const nudgeAtom = keep<Option.Option<Nudge>>(Option.none());
/**
 * @hime5 kikite.atoms.stale-atom
 * @internal
 */
export const staleAtom = keep(false);
/**
 * @hime5 kikite.atoms.previous-theme-atom
 * @internal
 */
export const previousThemeAtom = keep(storedPrevious());
/**
 * @hime5 kikite.atoms.panel-atom
 * @internal
 */
export const panelAtom = keep<Panel>("points");
/**
 * @hime5 kikite.atoms.saving-atom
 * @internal
 */
export const savingAtom = keep<Saving>({ status: "idle" });
/**
 * @hime5 kikite.atoms.recording-atom
 * @internal
 */
export const recordingAtom = keep<Recording>({ id: "", startedAt: NEVER });
/**
 * @hime5 kikite.atoms.leads-atom
 * @internal
 */
export const leadsAtom = keep<readonly Lead[]>([]);
/**
 * @hime5 kikite.atoms.researching-atom
 * @internal
 */
export const researchingAtom = keep<Researching>({ status: "idle" });

/** @internal */
export const summaryOf = (state: SummaryState): Option.Option<InterviewSummary> => {
  if (state.status === "empty") {
    return Option.none();
  }
  return state.summary;
};
