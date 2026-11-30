import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";

import { sectionMeta } from "#/shared/config/index.ts";
import type { Section } from "#/shared/config/index.ts";

const Indicator = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "span"> =>
  html.span
    .class("vt-nav-indicator bg-foreground absolute inset-x-0 -bottom-2 h-px")
    .attr("aria-hidden", "true");

/** @stability experimental */
export const NavLabel = <Msg>({
  html,
  active,
  section,
}: Readonly<{ html: Html.H<Msg>; active: boolean; section: Section }>): HtmlElement<
  Msg,
  "span"
> => {
  const indicator = pipe(
    Option.liftPredicate(html, () => active),
    Option.map(Indicator),
    Option.getOrNull,
  );
  return html.span
    .class(`${sectionMeta[section].titleTransition} relative`)
    .children(sectionMeta[section].title, indicator);
};
