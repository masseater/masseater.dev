import { Array as Arr, Effect, Order, Record as Rec, Stream, SubscriptionRef, pipe } from "effect";

import { newId } from "#/new-id.ts";

import type { Fields } from "./claude.ts";
import type { Doc, StoreShape } from "./doc.ts";

/** @hime5 nembrook.api.memory-store.folder */
type Folder = Readonly<Record<string, Fields>>;

/** @hime5 nembrook.api.memory-store.state */
type State = Readonly<Record<string, Folder>>;

/** @hime5 nembrook.api.memory-store.seed */
export interface Seed {
  readonly path: string;
  readonly id: string;
  readonly data: Fields;
}

/** @hime5 nembrook.memory-store.no-docs */
const NO_DOCS: Folder = {};

const byId = Order.mapInput(Order.String, (doc: Doc) => doc.id);

const folderOf = (state: State, path: string): Folder => state[path] ?? NO_DOCS;

const docsOf = (state: State, path: string): readonly Doc[] =>
  pipe(
    folderOf(state, path),
    Rec.toEntries,
    Arr.map(([id, data]) => ({ id, data })),
    Arr.sortBy(byId),
  );

const written = (state: State, { path, id, data }: Seed): State => ({
  ...state,
  [path]: { ...folderOf(state, path), [id]: data },
});

const merged = (state: State, { path, id, data }: Seed): State =>
  written(state, { path, id, data: { ...folderOf(state, path)[id], ...data } });

const removed = (state: State, { path, id }: Pick<Seed, "id" | "path">): State => ({
  ...state,
  [path]: Rec.remove(folderOf(state, path), id),
});

export const memoryStore = (seeds: readonly Seed[]): Effect.Effect<StoreShape> =>
  Effect.gen(function* build() {
    const ref = yield* SubscriptionRef.make(Arr.reduce(seeds, {}, written));
    return {
      watch: (path) =>
        SubscriptionRef.changes(ref).pipe(
          Stream.map((state) => docsOf(state, path)),
          Stream.changesWith((before, after) => Arr.makeEquivalence(Object.is)(before, after)),
        ),
      add: ({ path, prefix, data }) =>
        newId(prefix).pipe(
          Effect.tap((id) =>
            SubscriptionRef.update(ref, (state) => written(state, { path, id, data })),
          ),
        ),
      set: (entry) => SubscriptionRef.update(ref, (state) => written(state, entry)),
      update: (entry) => SubscriptionRef.update(ref, (state) => merged(state, entry)),
      remove: (entry) => SubscriptionRef.update(ref, (state) => removed(state, entry)),
    };
  });
