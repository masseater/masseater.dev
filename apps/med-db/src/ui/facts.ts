import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Predicate, String as Str, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 med-db.facts.separator */
const SEPARATOR = "・";

/** @stability experimental */
export const Facts = <Msg>(
  html: Html.H<Msg>,
  values: readonly (string | null)[],
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    values,
    Arr.filter(Predicate.isNotNull),
    Arr.filter(Str.isNonEmpty),
    Arr.join(SEPARATOR),
    Option.liftPredicate(Str.isNonEmpty),
    Option.map((facts) => html.p.class("text-muted-foreground").children(facts)),
    Option.toArray,
  );
