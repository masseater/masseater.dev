import type { publicCheckouts } from "@masseater.dev/public-checkouts";
import type { captured } from "@r_masseater/node-repo/process";
import { Array as Arr, String as Str, pipe } from "effect";
import type { Effect } from "effect";

type Checkout = Effect.Success<typeof publicCheckouts>[number];

type Captured = Readonly<Effect.Success<ReturnType<typeof captured>>>;

/** @internal */
export const linesOf = (
  { repository, directory }: Checkout,
  { output }: Pick<Captured, "output">,
): readonly string[] =>
  pipe(
    output,
    Str.replaceAll(`${directory}/`, ""),
    Str.split("\n"),
    Arr.filter(Str.isNonEmpty),
    Arr.map((line) => `${repository} ${line}`),
  );

/** @internal */
export const isSilent = ({ valid, output }: Captured): boolean =>
  !valid && Str.isEmpty(Str.trim(output));
