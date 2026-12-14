import type { LocalizedText } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/** @stability experimental */
export type TitledSectionOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>;

/** @stability experimental */
export const TitledSection = <Msg>({
  html,
  title,
  children,
}: TitledSectionOptions<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-col gap-4")
    .attr("data-slot", "titled")
    .children(html.h2.class("text-xl font-bold").children(title), ...children);
