import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

/** @stability experimental */
export const ExternalLink = <Msg>({
  html,
  href,
  text,
}: Readonly<{ html: Html.H<Msg>; href: string; text: string }>): HtmlElement<Msg, "a"> =>
  html.a.attrs({ href, target: "_blank", rel: "noreferrer" }).class("underline").children(text);
