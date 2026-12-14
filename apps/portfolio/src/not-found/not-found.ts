import { Heading, Link, Page, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { Arrow } from "#/ui/index.ts";

/** @stability experimental */
export const NotFound = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> => {
  const heading = Heading(html, { level: 1, size: "xl" }).children(messages.text("notFound"));
  const message = Text(html.p, { quiet: true }).children(messages.text("notFoundMessage"));
  const home = Link(html, { href: "/", quiet: true }).children(
    Arrow({ html, variant: "back" }),
    " ",
    messages.text("backHome"),
  );
  return Page(html.div, { width: "md" }).children(
    Surface(html.div, { glass: true, padding: "xl", gap: "lg" }).children(heading, message, home),
  );
};
