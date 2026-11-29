import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const NumberCell = <Msg>({
  html,
  full,
  compact,
  tone,
}: Readonly<{
  html: Html.H<Msg>;
  full: string;
  compact: string;
  tone: string;
}>): HtmlElement<Msg, "td"> =>
  html.td
    .class("py-2 pl-2 text-right align-top whitespace-nowrap tabular-nums")
    .class(tone)
    .children(
      html.span.class("sm:hidden").children(compact),
      html.span.class("hidden sm:inline").children(full),
    );
