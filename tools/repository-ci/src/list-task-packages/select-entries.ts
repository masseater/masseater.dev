import { Array as Arr, Function as Fn, String as Str, pipe } from "effect";

/** @hime5 repository-ci.select-entries.arity */
const ARITY = 2;

export const selectEntries: {
  (
    only: string,
  ): <Entry extends Readonly<{ name: string }>>(entries: readonly Entry[]) => readonly Entry[];
  <Entry extends Readonly<{ name: string }>>(
    entries: readonly Entry[],
    only: string,
  ): readonly Entry[];
} = Fn.dual(
  ARITY,
  <Entry extends Readonly<{ name: string }>>(
    entries: readonly Entry[],
    only: string,
  ): readonly Entry[] =>
    pipe(
      entries,
      Arr.filter(({ name }) => Str.isEmpty(only) || name === only),
    ),
);
