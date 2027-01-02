import { Option, String as Str, pipe } from "effect";

export const keywordOf = (keyword: string | undefined): Option.Option<string> =>
  pipe(Option.fromUndefinedOr(keyword), Option.filter(Str.isNonEmpty));

export const keywordArgs = (
  keyword: string | undefined,
): Option.Option<Readonly<{ keyword: string }>> =>
  pipe(
    keywordOf(keyword),
    Option.map((found) => ({ keyword: found })),
  );
