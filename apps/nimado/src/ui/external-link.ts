import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const ExternalLink = <Msg>({
  html,
  href,
  text,
}: Readonly<{ html: Html.H<Msg>; href: string; text: LocalizedText }>): HtmlElement<Msg, "a"> =>
  html.a.attrs({ href, target: "_blank", rel: "noreferrer" }).class("underline").children(text);
