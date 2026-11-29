import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { credit, hero } from "#/shared/config/index.ts";

/** @stability experimental */
export const Hero = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-wrap items-end justify-between gap-4")
    .children(
      html.h1.class("text-3xl font-bold tracking-tight sm:text-4xl").children(hero.title),
      html.a
        .class("border-border rounded-lg border px-4 py-2 text-sm font-medium")
        .attr("href", hero.href)
        .children(hero.source),
    );

/** @stability experimental */
export const SongCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  html.p
    .class("text-muted-foreground flex flex-wrap gap-x-3 text-sm")
    .children(
      html.span.attr("aria-hidden", "true").children(credit.mark),
      html.a.class("underline").attr("href", credit.href).children(credit.title),
      html.span.children(credit.author),
      html.span.children(credit.license),
    );
