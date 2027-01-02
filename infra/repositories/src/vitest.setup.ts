import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";
import { Hex } from "effect/encoding";
import { beforeEach } from "vite-plus/test";

import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.vitest-setup.key-bytes */
const KEY_BYTES = 32;

/** @hime5 repositories.vitest-setup.memory-store */
type MemoryStore = Readonly<{
  env: AppStoreEnv;
  rows: Readonly<{
    get: (name: string) => Option.Option<string>;
    set: (name: string, value: string) => void;
    remove: (name: string) => void;
    names: () => readonly string[];
  }>;
}>;

type Rows = MemoryStore["rows"];

type BoundStatement = ReturnType<ReturnType<AppStoreEnv["GITHUB_APP"]["prepare"]>["bind"]>;

const randomKey = (): string => Hex.encode(crypto.getRandomValues(new Uint8Array(KEY_BYTES)));

const unsupported = (query: string): Error => new Error(`the fake store does not run: ${query}`);

const selecting = (rows: Rows, [name = ""]: readonly string[]): BoundStatement => ({
  first: () => Promise.resolve(Option.getOrNull(rows.get(name))),
  run: () => Promise.reject(unsupported("SELECT with run")),
});

const isSwappable = (current: Option.Option<string>, expected: string): boolean =>
  Option.match(current, { onNone: () => true, onSome: (value) => value === expected });

const swapping = (
  rows: Rows,
  [name = "", value = "", expected = ""]: readonly string[],
): BoundStatement => ({
  first: (): Promise<unknown> => {
    const swapped = Option.liftPredicate(name, () => isSwappable(rows.get(name), expected));
    if (Option.isSome(swapped)) {
      rows.set(name, value);
    }
    return Promise.resolve(Option.getOrNull(swapped));
  },
  run: () => Promise.reject(unsupported("swap with run")),
});

const upserting = (rows: Rows, [name = "", value = ""]: readonly string[]): BoundStatement => ({
  first: () => Promise.reject(unsupported("upsert with first")),
  run: (): Promise<unknown> => {
    rows.set(name, value);
    return Promise.resolve({});
  },
});

const taking = (rows: Rows, [name = "", expected = ""]: readonly string[]): BoundStatement => ({
  first: (): Promise<unknown> => {
    const taken = Option.liftPredicate(name, () =>
      Option.exists(rows.get(name), (value) => value === expected),
    );
    if (Option.isSome(taken)) {
      rows.remove(name);
    }
    return Promise.resolve(Option.getOrNull(taken));
  },
  run: () => Promise.reject(unsupported("take with run")),
});

const sweeping = (rows: Rows, [from = "", to = ""]: readonly string[]): BoundStatement => ({
  first: () => Promise.reject(unsupported("sweep with first")),
  run: (): Promise<unknown> => {
    const swept = pipe(
      rows.names(),
      Arr.filter((name) => name >= from && name < to),
      Arr.map(rows.remove),
    );
    return Promise.resolve({ swept: swept.length });
  },
});

/** @hime5 repositories.vitest-setup.binder */
type Binder = (rows: Rows, values: readonly string[]) => BoundStatement;

/** @hime5 repositories.vitest-setup.binders */
const BINDERS: readonly (readonly [(query: string) => boolean, Binder])[] = [
  [Str.startsWith("SELECT value FROM github_app WHERE key = ?"), selecting],
  [Str.endsWith("WHERE github_app.value = ? RETURNING key"), swapping],
  [Str.endsWith("DO UPDATE SET value = excluded.value"), upserting],
  [
    (query): boolean =>
      query === "DELETE FROM github_app WHERE key = ? AND value = ? RETURNING key",
    taking,
  ],
  [(query): boolean => query === "DELETE FROM github_app WHERE key >= ? AND key < ?", sweeping],
];

const binding = (rows: Rows, query: string, values: readonly string[]): BoundStatement =>
  pipe(
    BINDERS,
    Arr.findFirst(([matches]) => matches(query)),
    Option.match({
      onNone: () => ({
        first: () => Promise.reject(unsupported(query)),
        run: () => Promise.reject(unsupported(query)),
      }),
      onSome: ([, bind]) => bind(rows, values),
    }),
  );

const rowsOf = (seed: Readonly<Record<string, string>>): Rows => {
  const stored = new Map(Rec.toEntries(seed));
  return {
    get: (name) => Option.fromNullishOr(stored.get(name)),
    set: (name, value): void => {
      stored.set(name, value);
    },
    remove: (name): void => {
      stored.delete(name);
    },
    names: () => [...stored.keys()],
  };
};

const memoryStore = (seed: Readonly<Record<string, string>> = {}): MemoryStore => {
  const rows = rowsOf(seed);
  return {
    env: {
      GITHUB_APP: {
        prepare: (query) => ({ bind: (...values) => binding(rows, query, values) }),
      },
      SEAL_KEY: randomKey(),
    },
    rows,
  };
};

declare module "vite-plus/test" {
  interface TestContext {
    readonly appStore: typeof memoryStore;
  }
}

beforeEach((context) => {
  Object.assign(context, { appStore: memoryStore });
});
