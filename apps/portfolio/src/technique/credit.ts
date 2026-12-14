import { Option, String as Str, pipe } from "effect";

import type { WikiImage } from "./technique.ts";

export const creditOf = ({ artist, title }: WikiImage): string =>
  pipe(
    Option.liftPredicate(artist, Str.isNonEmpty),
    Option.getOrElse(() => title),
  );
