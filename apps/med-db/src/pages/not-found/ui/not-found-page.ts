import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const NOT_FOUND = "ページが見つかりません";

/** @stability experimental */
export const NotFoundPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "h1"> =>
  html.h1.class("text-2xl font-bold").children(NOT_FOUND);
