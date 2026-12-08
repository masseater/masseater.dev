import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";
import { BookOpen } from "lucide";

/** @hime5 decision-bench.method-link.method-url */
const METHOD_URL = "https://masseater.dev/slog/mst-ja-decision-bench#採点";

/** @hime5 decision-bench.method-link.method-label */
const METHOD_LABEL = "採点方法を見る";

/** @stability experimental */
export const MethodLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  html.a
    .class("text-primary flex items-center gap-2 text-sm underline")
    .attr("href", METHOD_URL)
    .children(Icon({ html, node: BookOpen }), METHOD_LABEL);
