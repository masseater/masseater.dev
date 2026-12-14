import type { LocalizedText } from "@masseater.dev/plover";
import { Link } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const ExternalLink = <Msg>({
  html,
  href,
  text,
}: Readonly<{ html: Html.H<Msg>; href: string; text: LocalizedText }>): HtmlElement<Msg, "a"> =>
  Link(html, { href, external: true }).children(text);
