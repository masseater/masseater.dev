import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

/** @stability experimental */
export const EntryEmpty = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "p"> =>
  html.p
    .class(
      "glass-surface text-foreground/70 font-display px-6 py-16 text-center text-sm tracking-widest",
    )
    .children(messages.text("empty"));
