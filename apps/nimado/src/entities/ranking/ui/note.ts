import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const Note = <Msg>({
  html,
  text,
}: Readonly<{ html: Html.H<Msg>; text: string }>): HtmlElement<Msg, "p"> =>
  html.p.class("text-muted-foreground py-12 text-center text-sm").children(text);
