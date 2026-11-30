import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const Row = <Msg>({
  html,
  lead,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  lead: string;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "li"> =>
  html.li
    .class("flex flex-col gap-1 py-3 sm:flex-row sm:items-baseline sm:gap-6")
    .children(
      html.div.class("text-muted-foreground shrink-0 text-sm tabular-nums sm:w-36").children(lead),
      html.div.class("flex min-w-0 flex-1 flex-col gap-1 break-words").children(...children),
    );
