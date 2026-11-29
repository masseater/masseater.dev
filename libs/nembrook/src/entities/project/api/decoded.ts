import { Array as Arr, Predicate, Schema, pipe } from "effect";

import type { Doc } from "#/shared/api/index.ts";

const flat = (doc: Doc): unknown => {
  if (Predicate.isReadonlyObject(doc.data)) {
    return { ...doc.data, id: doc.id };
  }
  return { id: doc.id };
};

export const decoded =
  <Item>(schema: Schema.Codec<Item, unknown>) =>
  (docs: readonly Doc[]): readonly Item[] => {
    const decode = Schema.decodeUnknownOption(schema);
    return pipe(
      docs,
      Arr.map((doc) => decode(flat(doc))),
      Arr.getSomes,
    );
  };
