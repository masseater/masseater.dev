import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { CardHeader } from "./card-header.ts";
import { Card } from "./card.ts";

/** @stability experimental */
export const Section = <Msg>({
  html,
  title,
  meta = Option.none(),
  children,
}: Readonly<{
  html: Html.H<Msg>;
  title: string;
  meta?: Option.Option<string>;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "section"> =>
  Card(html).children(CardHeader({ html, title, meta }), ...children);
