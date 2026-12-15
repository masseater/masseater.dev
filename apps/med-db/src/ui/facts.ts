import type { LocalizedText } from "@masseater.dev/plover";
import { List, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Facts = <Msg>(
  html: Html.H<Msg>,
  values: readonly Option.Option<LocalizedText>[],
): readonly HtmlElement<Msg, "ul">[] =>
  pipe(
    Arr.getSomes(values),
    Option.liftPredicate(Arr.isReadonlyArrayNonEmpty),
    Option.map((facts) =>
      Text(List(html.ul, { inline: true, divided: true, gap: "sm" }), { quiet: true }).children(
        pipe(
          facts,
          Arr.map((fact) => html.li.key(fact).children(fact)),
        ),
      ),
    ),
    Option.toArray,
  );
