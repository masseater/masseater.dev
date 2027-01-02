import { Array as Arr, Effect, Option, Order, Record as Rec, String as Str, pipe } from "effect";
import type { Schema } from "effect";

import { encodeJson, isJsonArray, isObject, isOpaque } from "./json-lines.ts";
import type { Line } from "./json-lines.ts";

/** @internal */
export type Replaced<Value> = Readonly<{ value: Value; count: number }>;

/** @hime5 watashi.replace.replacer */
type Replacer = (text: string) => Replaced<string>;

/**
 * @hime5 watashi.replace.target
 * @internal
 */
export type Target = readonly [secret: string, ruleId: string];

/**
 * @hime5 watashi.replace.targets
 * @internal
 */
export type Targets = readonly Target[];

/** @hime5 watashi.replace.no-replacements */
const NO_REPLACEMENTS = 0;

/** @hime5 watashi.replace.separator-offset */
const SEPARATOR_OFFSET = 1;

const countOf = <Value>(items: readonly Replaced<Value>[]): number =>
  Arr.reduce(items, NO_REPLACEMENTS, (sum, item) => sum + item.count);

const valuesOf = <Value>(items: readonly Replaced<Value>[]): readonly Value[] =>
  pipe(
    items,
    Arr.map((item) => item.value),
  );

const byLongestTarget = Order.mapInput(
  Order.flip(Order.Number),
  ([secret]: Target) => secret.length,
);

const replaceOne = (state: Replaced<string>, [secret, ruleId]: Target): Replaced<string> => {
  if (!Str.includes(secret)(state.value)) {
    return state;
  }
  const parts = Str.split(secret)(state.value);
  return {
    value: Arr.join(parts, `[REDACTED:${ruleId}]`),
    count: state.count + parts.length - SEPARATOR_OFFSET,
  };
};

const replacerOf = (targets: Targets): Replacer => {
  const ordered = Arr.sort(targets, byLongestTarget);
  return (text) => Arr.reduce(ordered, { value: text, count: NO_REPLACEMENTS }, replaceOne);
};

const replaceJson =
  (replace: Replacer) =>
  (value: Schema.Json): Replaced<Schema.Json> => {
    if (typeof value === "string") {
      return replace(value);
    }
    if (isJsonArray(value)) {
      const items = pipe(value, Arr.map(replaceJson(replace)));
      return { value: valuesOf(items), count: countOf(items) };
    }
    if (isObject(value)) {
      const opaque = isOpaque(value);
      const entries = pipe(
        value,
        Rec.map((item, key): Replaced<Schema.Json> => {
          if (opaque(key)) {
            return { value: item, count: NO_REPLACEMENTS };
          }
          return replaceJson(replace)(item);
        }),
      );
      return {
        value: pipe(
          entries,
          Rec.map((item) => item.value),
        ),
        count: countOf(Rec.values(entries)),
      };
    }
    return { value, count: NO_REPLACEMENTS };
  };

const replaceRaw = (replace: Replacer, line: Line): Replaced<Line> => {
  const replaced = replace(line.raw);
  return { value: { raw: replaced.value, json: Option.none() }, count: replaced.count };
};

const replaceLine =
  (replace: Replacer) =>
  (line: Line): Effect.Effect<Replaced<Line>> =>
    Option.match(line.json, {
      onNone: () => Effect.succeed(replaceRaw(replace, line)),
      onSome: (json) => {
        const replaced = replaceJson(replace)(json);
        if (replaced.count === NO_REPLACEMENTS) {
          return Effect.succeed({ value: line, count: NO_REPLACEMENTS });
        }
        return encodeJson(replaced.value).pipe(
          Effect.map((raw) => ({
            value: { raw, json: Option.some(replaced.value) },
            count: replaced.count,
          })),
        );
      },
    });

/** @internal */
export const applyTargets =
  (targets: Targets) =>
  (lines: readonly Line[]): Effect.Effect<Replaced<readonly Line[]>> => {
    const replace = replaceLine(replacerOf(targets));
    return pipe(
      lines,
      (items) => Effect.forEach(items, replace, { concurrency: 1 }),
      Effect.map((applied) => ({ value: valuesOf(applied), count: countOf(applied) })),
    );
  };
