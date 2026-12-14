import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

import { messages } from "./messages.ts";

/** @stability experimental */
export const NotFoundHeading = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "h1"> =>
  html.h1.class("text-2xl font-bold").children(messages.text("notFound"));
