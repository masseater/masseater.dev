import { DateTime, Option, pipe } from "effect";

export const monthEnd = (month: string): string =>
  pipe(
    DateTime.make(`${month}-01T00:00:00Z`),
    Option.map((start) => pipe(start, DateTime.endOf("month"), DateTime.formatIsoDateUtc)),
    Option.getOrElse(() => `${month}-31`),
  );
