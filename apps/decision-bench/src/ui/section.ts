import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const Section = <Msg>({
  html,
  id,
  title,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  id: string;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-col gap-4")
    .children(html.h2.id(id).class("text-lg font-semibold").children(title), ...children);

/** @stability experimental */
export const Figure = <Msg>({
  html,
  title,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "figure"> =>
  html.figure
    .class("flex flex-col gap-2")
    .children(html.figcaption.class("text-sm font-medium").children(title), ...children);
