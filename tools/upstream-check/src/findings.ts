import type { publicCheckouts } from "@masseater.dev/public-checkouts";
import { Array as Arr, String as Str, pipe } from "effect";
import type { Effect } from "effect";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

/** @internal */
export const linesOf = ({ repository, directory }: Checkout, output: string): readonly string[] =>
  pipe(
    output,
    Str.replaceAll(`${directory}/`, ""),
    Str.split("\n"),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => `${repository} ${line}`),
  );
