import type { LocalizedText } from "@r_masseater/plover";
import type { HtmlElement } from "@r_masseater/plover/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { CardHeader } from "./card-header.ts";
import { Card } from "./card.ts";

/** @stability experimental */
export const Section = <Msg>({
  html,
  title,
  meta,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "section"> =>
  Card(html).children(CardHeader({ html, title, meta }), ...children);
