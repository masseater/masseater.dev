import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { danceSource } from "#/features/dance-stage/model/source.ts";

/** @stability experimental */
export const DanceCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  html.p
    .class("text-muted-foreground text-xs leading-relaxed")
    .children(
      `素材は${danceSource.performer}さんの`,
      html.a
        .class("decoration-foreground/30 hover:decoration-foreground underline underline-offset-4")
        .attrs({ href: danceSource.url, rel: "noreferrer", target: "_blank" })
        .children(`「${danceSource.title}」`),
    );
