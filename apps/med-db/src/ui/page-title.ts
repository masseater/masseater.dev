import { Badge, PageHeader, Stack, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const PageTitle = <Msg>(
  html: Html.H<Msg>,
  { title, description }: Readonly<{ title: string; description: string }>,
): HtmlElement<Msg, "header"> =>
  PageHeader(html, {
    title: [title],
    children: [Text(html.p, { quiet: true }).children(description)],
  });

/** @stability experimental */
export const PageRows = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "lg" });

/** @stability experimental */
export const PageSections = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "xl" });

/** @stability experimental */
export const PillItem = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "li"> =>
  Text(Badge(html.li, { tone: Tone.secondary }), { bold: true });
