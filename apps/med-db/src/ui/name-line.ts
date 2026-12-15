import { formatList, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const NameLine = <Msg>(
  html: Html.H<Msg>,
  names: readonly string[],
  sentence: (listed: LocalizedText) => LocalizedText,
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Option.liftPredicate(names, Arr.isReadonlyArrayNonEmpty),
    Option.map((shown) =>
      pipe(
        shown,
        Arr.map((name) => verbatim(name)),
        (listed) => formatList(listed),
        sentence,
      ),
    ),
    Option.map((text) => Text(html.p, { quiet: true, size: "sm" }).children(text)),
    Option.toArray,
  );
