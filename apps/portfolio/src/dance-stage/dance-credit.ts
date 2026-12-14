import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { danceSource } from "#/dance-stage/source.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const DanceCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> => {
  const parts = pipe(
    messages.rich("danceCredit", { performer: danceSource.performer, title: danceSource.title }),
    Arr.map(({ text, tag }) =>
      Option.match(tag, {
        onNone: () => text,
        onSome: () =>
          html.a
            .class(
              "decoration-foreground/30 hover:decoration-foreground underline underline-offset-4",
            )
            .attrs({ href: danceSource.url, rel: "noreferrer", target: "_blank" })
            .children(text),
      }),
    ),
  );
  return html.p.class("text-muted-foreground text-xs leading-relaxed").children(...parts);
};
