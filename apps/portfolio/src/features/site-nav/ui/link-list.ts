import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import type { Direction } from "#/features/site-nav/model/direction.ts";

/** @hime5 portfolio.link-list.list-class */
const LIST_CLASS = {
  row: "flex flex-wrap justify-center gap-x-4",
  header: "flex justify-between sm:justify-center sm:gap-x-4",
} as const;

/** @stability experimental */
export const LinkList = <Msg>({
  html,
  direction,
}: Readonly<{ html: Html.H<Msg>; direction: Direction }>): HtmlElement<Msg, "ul"> =>
  html.ul.class(LIST_CLASS[direction]).attr("role", "list");
