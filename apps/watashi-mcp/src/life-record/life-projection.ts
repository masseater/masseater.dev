import { Array as Arr, Option, Predicate, Record as Rec, String as Str, pipe } from "effect";

import type { Body } from "./life-record.ts";

const nestedValue = (value: unknown, rest: readonly string[]): Option.Option<unknown> =>
  Arr.match(rest, {
    onEmpty: () => Option.some(value),
    onNonEmpty: ([key, ...tail]) =>
      pipe(
        Option.liftPredicate(value, Predicate.isObject),
        Option.flatMap((object) => Rec.get(object, key)),
        Option.flatMap((inner) => nestedValue(inner, tail)),
      ),
  });

const nestOf = (rest: readonly string[], value: unknown): unknown =>
  Arr.matchRight(rest, {
    onEmpty: () => value,
    onNonEmpty: (init, last) => nestOf(init, Rec.singleton(last, value)),
  });

const pathValue =
  (body: Body) =>
  (path: string): Option.Option<readonly [string, unknown]> => {
    const [head, ...rest] = pipe(path, Str.split("."));
    return pipe(
      Rec.get(body, head),
      Option.flatMap((value) => nestedValue(value, rest)),
      Option.map((value): readonly [string, unknown] => [head, nestOf(rest, value)]),
    );
  };

const deepMerge = (left: unknown, right: unknown): unknown => {
  if (Predicate.isObject(left) && Predicate.isObject(right)) {
    return Rec.union(left, right, deepMerge);
  }
  return right;
};

const mergeInto = (out: Body, [key, value]: readonly [string, unknown]): Body => {
  const merged = pipe(
    Rec.get(out, key),
    Option.match({ onNone: () => value, onSome: (current) => deepMerge(current, value) }),
  );
  return { ...out, [key]: merged };
};

export const projected =
  (fields: readonly string[]) =>
  (item: Body): Body => {
    const picked = pipe(fields, Arr.map(pathValue(item)), Arr.getSomes);
    const base = pipe(
      item,
      Rec.filter((_value, key) => key === "ref"),
    );
    return Arr.reduce(picked, base, mergeInto);
  };
