import { shardOf } from "@masseater.dev/nimado";
import { Array as Arr, pipe } from "effect";

export const toggled = ({
  expanded,
  id,
}: Readonly<{ expanded: readonly number[]; id: number }>): readonly number[] => {
  if (Arr.contains(expanded, id)) {
    return pipe(
      expanded,
      Arr.filter((open) => open !== id),
    );
  }
  return Arr.append(expanded, id);
};

export const shardsOf = (expanded: readonly number[]): readonly Readonly<{ shard: number }>[] =>
  pipe(
    expanded,
    Arr.map(shardOf),
    Arr.dedupe,
    Arr.map((shard) => ({ shard })),
  );
