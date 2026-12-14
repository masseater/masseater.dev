import type { LocalizedText } from "@masseater.dev/plover";
import { Heading, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  Stack(html.section, { gap: "md" }).children(
    Heading(html, { level: 2, size: "md" }).id(id).children(title),
    ...children,
  );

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
  Stack(html.figure, { gap: "sm" }).children(
    Text(html.figcaption, { size: "sm", bold: true }).children(title),
    ...children,
  );
