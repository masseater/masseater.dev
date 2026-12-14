import type { LocalizedText } from "@masseater.dev/plover";
import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { CardHeader } from "#/ui/index.ts";

/** @stability experimental */
export const LinkedHeader = <Msg>({
  html,
  title,
  meta,
  label,
  route,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  meta?: LocalizedText | undefined;
  label: LocalizedText;
  route: AppRouteValue;
}>): HtmlElement<Msg, "header"> => {
  const link = Link(html, { href: AppRoute.print(route), tone: Tone.primary });
  return CardHeader({ html, title, meta }).children(Text(link, { size: "sm" }).children(label));
};
