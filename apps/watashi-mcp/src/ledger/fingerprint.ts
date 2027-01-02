import { Array as Arr, Effect, HashMap, Option, pipe } from "effect";
import { Digest } from "effect/crypto";

import { normalized } from "./categories.ts";

/** @hime5 watashi-mcp.ledger.fingerprint.entry */
export type Entry = Readonly<{ date: string; amount: number; description: string }>;

/** @hime5 watashi-mcp.ledger.fingerprint.fingerprint */
export type Fingerprint = Readonly<{ normalized: string; hash: string }>;

/** @hime5 watashi-mcp.ledger.fingerprint.source */
export type Source = Readonly<{ accountId: string; entries: readonly Entry[] }>;

/** @hime5 watashi-mcp.fingerprint.separator */
const SEPARATOR = "\u0000";

/** @hime5 watashi-mcp.fingerprint.unseen-count */
const UNSEEN_COUNT = 0;

/** @hime5 watashi-mcp.fingerprint.step */
const STEP = 1;

const keyOf =
  (accountId: string) =>
  (entry: Entry): string =>
    Arr.join(
      [accountId, entry.date, String(entry.amount), normalized(entry.description)],
      SEPARATOR,
    );

const occurrences = (keys: readonly string[]): readonly number[] =>
  pipe(
    keys,
    Arr.mapAccum(HashMap.empty<string, number>(), (seen, key) => {
      const count = pipe(
        HashMap.get(seen, key),
        Option.getOrElse(() => UNSEEN_COUNT),
      );
      return [HashMap.set(seen, key, count + STEP), count];
    }),
    ([, counts]) => counts,
  );

const hashOf = Effect.fn(function* hashOf(text: string) {
  const digest = yield* Digest.Digest;
  return yield* digest.digestHex(Digest.sha256, new TextEncoder().encode(text));
});

const printOf = ([entry, [key, nth]]: readonly [Entry, readonly [string, number]]): Effect.Effect<
  Fingerprint,
  never,
  Digest.Digest
> => {
  const keyed = Arr.join([key, String(nth)], SEPARATOR);
  const text = normalized(entry.description);
  return pipe(
    hashOf(keyed),
    Effect.map((hash): Fingerprint => ({ normalized: text, hash })),
  );
};

/** @internal */
export const fingerprints = ({
  accountId,
  entries,
}: Source): Effect.Effect<readonly Fingerprint[], never, Digest.Digest> => {
  const keys = pipe(entries, Arr.map(keyOf(accountId)));
  const numbered = Arr.zip(keys, occurrences(keys));
  return Effect.forEach(Arr.zip(entries, numbered), printOf, { concurrency: 1 });
};
