import { DomLink } from "@masseater.dev/plover/ui";
import { DateTime, Effect, Schema } from "effect";
import { Atom } from "effect/reactivity";

import { SessionRecord } from "#/api/index.ts";
import type { RecordedSession } from "#/api/index.ts";
import { read } from "#/registry.ts";

import {
  entriesAtom,
  heardAtom,
  leadsAtom,
  progressAtom,
  recordingAtom,
  summaryAtom,
  summaryOf,
} from "./atoms.ts";

/** @internal */
export const encodeRecord = (record: RecordedSession): Effect.Effect<string> =>
  Schema.encodeEffect(Schema.fromJsonString(SessionRecord))(record).pipe(Effect.orDie);

const download = (json: string, name: string): Effect.Effect<void> =>
  Effect.sync(() => {
    const href = URL.createObjectURL(new Blob([json], { type: "application/json" }));
    DomLink({ href }).attrs({ download: name }).node.click();
    URL.revokeObjectURL(href);
  });

/**
 * @hime5 kikite.record.record-of
 * @internal
 */
export const recordOf = Effect.gen(function* recordOf() {
  const state = yield* read(summaryAtom);
  const record: RecordedSession = {
    startedAt: (yield* read(recordingAtom)).startedAt,
    entries: yield* read(entriesAtom),
    progress: yield* read(progressAtom),
    withdrawn: (yield* read(heardAtom)).withdrawn,
    summary: summaryOf(state),
    leads: yield* read(leadsAtom),
  };
  return record;
});

/** @hime5 kikite.record.save-record */
const saveRecord = Effect.gen(function* saveRecord() {
  const json = yield* recordOf.pipe(Effect.flatMap(encodeRecord));
  const now = yield* DateTime.now;
  yield* download(json, `kikite-${DateTime.formatIso(now)}.json`);
});

/**
 * @hime5 kikite.record.save-atom
 * @internal
 */
export const saveAtom = Atom.fn(() => saveRecord);
