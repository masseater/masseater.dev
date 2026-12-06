import { Match, Redacted } from "effect";

export const plainSecret = (secret: string | Redacted.Redacted): string =>
  Match.value(secret).pipe(
    Match.when(Match.string, (plain) => plain),
    Match.orElse((redacted) => Redacted.value(redacted)),
  );
