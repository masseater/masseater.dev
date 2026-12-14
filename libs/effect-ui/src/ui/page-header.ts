import type { LocalizedText } from "@masseater.dev/plover";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/** @stability experimental */
export type PageHeaderOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  children: View.Children<Msg, never>;
}>;

/** @stability experimental */
export const PageHeader = <Msg>({
  html,
  title,
  children,
}: PageHeaderOptions<Msg>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex flex-col gap-5")
    .attr("data-slot", "page-header")
    .children(
      html.h1.class("text-3xl leading-tight font-bold md:text-4xl").children(title),
      ...children,
    );
