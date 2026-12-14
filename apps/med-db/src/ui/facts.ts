import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Facts = <Msg>(
  html: Html.H<Msg>,
  values: readonly Option.Option<LocalizedText>[],
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Arr.getSomes(values),
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.map((facts) =>
      html.p.class("text-muted-foreground [&>span+span]:before:content-['・']").children(
        pipe(
          facts,
          Arr.map((fact) => html.span.children(fact)),
        ),
      ),
    ),
    Option.toArray,
  );
