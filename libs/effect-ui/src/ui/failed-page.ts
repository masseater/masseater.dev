import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

import { messages } from "./messages.ts";

/** @stability experimental */
export const FailedPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-xl flex-col gap-3 p-6")
    .children(
      html.h1.class("text-2xl font-bold").children(messages.text("failed")),
      html.p.children(messages.text("retry")),
    );
