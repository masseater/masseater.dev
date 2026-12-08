import { Array as Arr, Effect, Queue, Stream, pipe } from "effect";

import { newId } from "#/new-id.ts";

import type { Db } from "./claude.ts";
import type { Doc, StoreShape } from "./doc.ts";

/** @hime5 nembrook.claude-store.quiet */
const quiet = { log: "Warn", message: "the page database refused a write" } as const;

const wrote = (write: () => Promise<unknown>): Effect.Effect<void> =>
  Effect.tryPromise({ try: write, catch: String }).pipe(Effect.ignore(quiet));

const listen = (db: Db, path: string): Stream.Stream<readonly Doc[]> =>
  Stream.callback<readonly Doc[]>((queue) =>
    Effect.acquireRelease(
      Effect.sync(() =>
        db.collection(path).onSnapshot(
          (snapshot) => {
            Queue.offerUnsafe(
              queue,
              pipe(
                snapshot.docs,
                Arr.map((doc) => ({ id: doc.id, data: doc.data() })),
              ),
            );
          },
          () => {
            Queue.offerUnsafe(queue, []);
          },
        ),
      ),
      (unsubscribe) => Effect.sync(unsubscribe),
    ),
  );

export const claudeStore = (db: Db): StoreShape => ({
  watch: (path) => listen(db, path),
  add: ({ path, prefix, data }) =>
    newId(prefix).pipe(Effect.tap((id) => wrote(() => db.doc(`${path}/${id}`).set(data)))),
  set: ({ path, id, data }) => wrote(() => db.doc(`${path}/${id}`).set(data)),
  update: ({ path, id, data }) => wrote(() => db.doc(`${path}/${id}`).update(data)),
  remove: ({ path, id }) => wrote(() => db.doc(`${path}/${id}`).delete()),
});
