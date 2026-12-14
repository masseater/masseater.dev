import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Option, Predicate, String as Str, pipe } from "effect";

import { messages } from "#/config/index.ts";

/** @hime5 portal.month-label.month-start */
const MONTH_START = 5;

/** @stability experimental */
export const monthLabel = (month: unknown): LocalizedText =>
  pipe(
    Option.liftPredicate(month, Predicate.isString),
    Option.map((text) => messages.text("monthOf", { month: Number(Str.slice(MONTH_START)(text)) })),
    Option.getOrElse(() => verbatim("")),
  );
