import { Surface, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Note = <Msg>(
  html: Html.H<Msg>,
  text: string | null,
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Option.fromNullOr(text),
    Option.map((shown) =>
      Text(Surface(html.p, { tone: Tone.muted, padding: "sm" }), { size: "sm" }).children(shown),
    ),
    Option.toArray,
  );
