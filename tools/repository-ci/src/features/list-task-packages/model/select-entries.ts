import { Array as Arr, Function as Fn, String as Str, pipe } from "effect";

const ARITY = 2;

export const selectEntries: {
  (
    only: string,
  ): <Entry extends Readonly<{ key: string }>>(entries: readonly Entry[]) => readonly Entry[];
  <Entry extends Readonly<{ key: string }>>(
    entries: readonly Entry[],
    only: string,
  ): readonly Entry[];
} = Fn.dual(
  ARITY,
  <Entry extends Readonly<{ key: string }>>(
    entries: readonly Entry[],
    only: string,
  ): readonly Entry[] =>
    pipe(
      entries,
      Arr.filter(({ key }) => Str.isEmpty(only) || key === only),
    ),
);
