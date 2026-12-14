import { formatDateTime } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { DateTime, Option } from "effect";

/** @stability experimental */
export const formatDate = (value: string | null): Option.Option<LocalizedText> =>
  Option.fromNullOr(value).pipe(
    Option.flatMap((input) => DateTime.make(input)),
    Option.map((utc) => formatDateTime(utc, { timeZone: "UTC", dateStyle: "long" })),
  );
