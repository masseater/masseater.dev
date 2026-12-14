import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import { credit, hero } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const Hero = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-wrap items-end justify-between gap-4")
    .children(
      html.h1
        .class("text-3xl font-bold tracking-tight sm:text-4xl")
        .children(messages.text("heroTitle")),
      html.a
        .class("border-border rounded-lg border px-4 py-2 text-sm font-medium")
        .attr("href", hero.href)
        .children(messages.text("source")),
    );

/** @stability experimental */
export const SongCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  html.p
    .class("text-muted-foreground flex flex-wrap gap-x-3 text-sm")
    .children(
      html.span.attr("aria-hidden", "true").children(verbatim(credit.mark)),
      html.a.class("underline").attr("href", credit.href).children(verbatim(credit.title)),
      html.span.children(verbatim(credit.author)),
      html.span.children(verbatim(credit.license)),
    );
