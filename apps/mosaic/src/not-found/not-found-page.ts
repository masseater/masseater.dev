import { Heading, Link, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const back = Link(html, { href: AppRoute.print(AppRoute.Gallery()) });
  return Page(html.main, { width: "sm", gap: "lg", padding: "xl" }).children(
    Heading(html, { level: 1 }).children(messages.text("notFound")),
    back.children(messages.text("backToList")),
  );
};
