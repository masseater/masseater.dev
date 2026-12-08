import { Array as Arr, Effect, Ref, Schedule } from "effect";

import { saveSession } from "#/shared/api/index.ts";
import { recordingAtom, savingAtom } from "#/shared/interview/model/atoms.ts";
import { encodeRecord, recordOf } from "#/shared/interview/model/record.ts";
import { read, write } from "#/shared/lib/registry.ts";
import { runtime } from "#/shared/lib/runtime.ts";

/** @hime5 kikite.upload.save-every */
const SAVE_EVERY = "3 seconds";

/** @internal */
export const upload = Effect.fn("kikite.saveSession")(function* upload() {
  const record = yield* recordOf;
  if (Arr.isReadonlyArrayEmpty(record.entries)) {
    return;
  }
  const { id } = yield* read(recordingAtom);
  yield* write(savingAtom, { status: "saving" });
  yield* saveSession({ id, record }).pipe(
    Effect.matchEffect({
      onSuccess: () => write(savingAtom, { status: "saved" }),
      onFailure: ({ message }) => write(savingAtom, { status: "failed", message }),
    }),
  );
});

const saveIfChanged = Effect.fn("kikite.saveIfChanged")(function* saveIfChanged(
  last: Ref.Ref<string>,
) {
  const json = yield* recordOf.pipe(Effect.flatMap(encodeRecord));
  if (json === (yield* Ref.get(last))) {
    return;
  }
  yield* upload();
  if ((yield* read(savingAtom)).status === "saved") {
    yield* Ref.set(last, json);
  }
});

/** @hime5 kikite.upload.autosaving @internal */
export const autosaving = Effect.gen(function* autosaving() {
  const last = yield* Ref.make("");
  yield* last.pipe(saveIfChanged, Effect.repeat(Schedule.spaced(SAVE_EVERY)));
});

/** @hime5 kikite.upload.upload-atom @internal */
export const uploadAtom = runtime.fn(() => upload());
