import type { Captured } from "@r_masseater/node-repo/process";
import { Array as Arr, String as Str, pipe } from "effect";

/** @internal */
export const linesOf = (
  repository: string,
  { output }: Pick<Captured, "output">,
): readonly string[] =>
  pipe(
    Str.split(output, "\n"),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => `${repository} ${line}`),
  );

/** @internal */
export const isSilent = ({ valid, output }: Captured): boolean =>
  !valid && Str.isEmpty(Str.trim(output));
