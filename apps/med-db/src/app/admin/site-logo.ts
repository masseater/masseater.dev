import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { SITE_NAME } from "#/shared/config/index.ts";

const PLAY_MARK = "▶";

/** @stability experimental */
export const HomeLink = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  html.a
    .attr("href", "/")
    .attr("aria-label", "トップへ")
    .children(
      html.span
        .class("flex items-center gap-2")
        .children(
          html.span
            .attr("aria-hidden", "true")
            .class(
              "bg-primary text-primary-foreground flex size-8 -rotate-6 items-center justify-center rounded-lg text-sm",
            )
            .children(PLAY_MARK),
          html.span.class("font-display text-xl tracking-wide").children(SITE_NAME),
        ),
    );
