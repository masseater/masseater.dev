import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";
import { BookOpen } from "lucide";

import { messages } from "#/config/index.ts";

/** @hime5 decision-bench.method-link.method-url */
const METHOD_URL = "https://masseater.dev/slog/mst-ja-decision-bench#採点";

/** @stability experimental */
export const MethodLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  html.a
    .class("text-primary flex items-center gap-2 text-sm underline")
    .attr("href", METHOD_URL)
    .children(Icon({ html, node: BookOpen }), messages.text("methodLink"));
