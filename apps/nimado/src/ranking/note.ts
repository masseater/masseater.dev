import type { LocalizedText } from "@masseater.dev/plover";
import { EmptyState } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Note = <Msg>({
  html,
  text,
}: Readonly<{ html: Html.H<Msg>; text: LocalizedText }>): HtmlElement<Msg, "div"> =>
  EmptyState(html, { title: text });
