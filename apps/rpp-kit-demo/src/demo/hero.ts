import { verbatim } from "@masseater.dev/plover";
import { ButtonLink, Cluster, Heading, Link, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { credit, hero } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const Hero = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "section"> =>
  Cluster(html.section, { justify: "between", align: "end", gap: "md" }).children(
    Heading(html, { level: 1, size: "xl" }).children(messages.text("heroTitle")),
    ButtonLink(html, { href: hero.href, variant: "outline" }).children(messages.text("source")),
  );

/** @stability experimental */
export const SongCredit = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  Text(Cluster(html.p, { gap: "sm" }), { size: "sm", quiet: true }).children(
    html.span.attr("aria-hidden", "true").children(verbatim(credit.mark)),
    Link(html, { href: credit.href }).children(verbatim(credit.title)),
    html.span.children(verbatim(credit.author)),
    html.span.children(verbatim(credit.license)),
  );
