import { containingPattern } from "@r_masseater/tarnivel/like";
import { or } from "drizzle-orm";
import type { SQL } from "drizzle-orm";
import type { EffectDrizzleQueryError } from "drizzle-orm/effect-core";
import {
  Array as Arr,
  DateTime,
  Effect,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { Context } from "effect";

import { Database } from "./client.server.ts";
import type { Build } from "./client.server.ts";
import { StorageFailed } from "./storage-failed.ts";

type Batched = Parameters<Context.Service.Shape<typeof Database>["atomically"]>[0][0];

/** @hime5 watashi-mcp.db.storage.write-failure */
export type WriteFailure = Readonly<{ duplicate: boolean; message: string }>;

/** @hime5 watashi-mcp.storage.server.unique-violation */
const UNIQUE_VIOLATION = "UNIQUE constraint failed";

const messagesOf = (cause: unknown): readonly string[] =>
  Option.liftPredicate(cause, Predicate.isError).pipe(
    Option.match({
      onNone: () => pipe(Option.fromNullishOr(cause), Option.map(String), Option.toArray),
      onSome: (error) => [error.message, ...messagesOf(error.cause)],
    }),
  );

const writeFailure = (cause: unknown): WriteFailure => {
  const messages = messagesOf(cause);
  return {
    duplicate: pipe(messages, Arr.some(Str.includes(UNIQUE_VIOLATION))),
    message: pipe(messages, Arr.join(": ")),
  };
};

export const attempt = Effect.fn(function* attempt<Row>(
  run: Build<Effect.Effect<Row, EffectDrizzleQueryError>>,
) {
  const { db } = yield* Database;
  return yield* run(db).pipe(Effect.mapError(writeFailure));
});

export const atomic = Effect.fn(function* atomic(writes: Arr.NonEmptyReadonlyArray<Batched>) {
  const { atomically } = yield* Database;
  return yield* atomically(writes).pipe(Effect.mapError(writeFailure));
});

export const toStorageFailed = ({ message }: WriteFailure): StorageFailed =>
  StorageFailed.make({ message });

export const query = <Row>(
  run: Build<Effect.Effect<Row, EffectDrizzleQueryError>>,
): Effect.Effect<Row, StorageFailed, Database> =>
  attempt(run).pipe(Effect.mapError(toStorageFailed));

export const stored = <Done>(run: () => PromiseLike<Done>): Effect.Effect<Done, StorageFailed> =>
  Effect.tryPromise({ try: run, catch: writeFailure }).pipe(Effect.mapError(toStorageFailed));

export const firstRow =
  <Failure>(onEmpty: () => Failure) =>
  <Row>(rows: readonly Row[]): Effect.Effect<Row, Failure, Database> =>
    Effect.fromOption(Arr.head(rows)).pipe(Effect.mapError(onEmpty));

/** @hime5 watashi-mcp.storage.server.now-iso */
export const nowIso = DateTime.now.pipe(Effect.map(DateTime.formatIso));

export const termsOf = (text: string): readonly string[] =>
  pipe(text, Str.split(/\s+/u), Arr.filter(Str.isNonEmpty), Arr.dedupe);

export const anyTermMatches =
  (matchesOf: (pattern: string) => SQL[]) =>
  (terms: readonly string[]): Option.Option<SQL> => {
    const matches = pipe(
      terms,
      Arr.flatMap((term) => matchesOf(containingPattern(term))),
    );
    return Option.fromNullishOr(or(...matches));
  };

/** @hime5 watashi-mcp.storage.server.key-step */
const KEY_STEP = 1;

/** @hime5 watashi-mcp.storage.server.initial-key */
const INITIAL_KEY = 1;

export const nextAfterMax = (rows: readonly Readonly<{ max: number | null }>[]): number =>
  pipe(
    Arr.head(rows),
    Option.flatMap((row) => Option.fromNullishOr(row.max)),
    Option.match({ onNone: () => INITIAL_KEY, onSome: (value) => value + KEY_STEP }),
  );

export const encodeJson = (value: unknown): Effect.Effect<string> =>
  Schema.encodeUnknownEffect(Schema.fromJsonString(Schema.Unknown))(value).pipe(Effect.orDie);
