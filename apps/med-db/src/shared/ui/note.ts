import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";

/** @stability experimental */
export const Note = <Msg>(
  html: Html.H<Msg>,
  text: string | null,
): readonly HtmlElement<Msg, "p">[] =>
  pipe(
    Option.fromNullOr(text),
    Option.map((shown) =>
      html.p
        .class("bg-muted text-muted-foreground w-full rounded-lg px-3 py-2 text-sm break-all")
        .children(shown),
    ),
    Option.toArray,
  );
