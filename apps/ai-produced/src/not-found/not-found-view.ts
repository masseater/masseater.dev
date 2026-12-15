import { Heading, Link, Page } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const NotFoundView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  Page(html.main, { width: "md", gap: "md" }).children(
    Heading(html, { level: 1, size: "lg" }).children(messages.text("notFound")),
    Link(html, { href: `${BASE_PATH}/` }).children(messages.text("back")),
  );
