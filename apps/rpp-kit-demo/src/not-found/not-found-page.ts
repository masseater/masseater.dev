import { Heading, Link, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "lg", gap: "lg" }).children(
    Heading(html, { level: 1, size: "lg" }).children(messages.text("notFound")),
    Link(html, { href: AppRoute.print(AppRoute.Demo()) }).children(messages.text("back")),
  );
