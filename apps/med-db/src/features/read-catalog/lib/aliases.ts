import { Array as Arr, Option, pipe } from "effect";

type AliasRow = Readonly<{ owner: number; alias: string }>;

export const aliasesBy = (rows: readonly AliasRow[]): ((id: number) => readonly string[]) => {
  const grouped = Arr.groupBy(rows, (row) => row.owner.toString());
  return (id) =>
    pipe(
      Option.fromUndefinedOr(grouped[id.toString()]),
      Option.map(Arr.map((row) => row.alias)),
      Option.getOrElse((): readonly string[] => []),
    );
};
