import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { Arrow } from "#/shared/ui/index.ts";

const CODE = "404";
const TITLE = "ページが見つからない";
const MESSAGE = "URL が間違っているか、ページが移動した可能性がある。";
const BACK = "トップへ戻る";

/** @stability experimental */
export const NotFound = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div
    .class(
      "glass-surface mx-auto flex w-full max-w-3xl flex-col gap-6 px-6 py-12 sm:px-12 sm:py-16",
    )
    .children(
      html.p
        .class("font-display text-foreground/20 text-8xl font-extralight tabular-nums sm:text-9xl")
        .attr("aria-hidden", "true")
        .children(CODE),
      html.h1.class("font-display text-3xl font-light sm:text-4xl").children(TITLE),
      html.p.class("text-foreground/70").children(MESSAGE),
      html.a
        .class("stage-link group flex gap-2 self-start")
        .attr("href", "/")
        .children(Arrow({ html, variant: "back" }), BACK),
    );
