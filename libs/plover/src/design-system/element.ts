import type { Html } from "effect/ui/html";

/**
 * @hime5 plover.design-system.html-element
 * @stability experimental
 */
export type HtmlElement<Msg, Tag extends Html.ContainerTag> = Html.Element<
  Msg,
  never,
  Html.EventsOf<Tag>,
  HTMLElementTagNameMap[Tag],
  Tag
>;

/**
 * @hime5 plover.design-system.void-html-element
 * @stability experimental
 */
export type VoidHtmlElement<Msg, Tag extends Html.VoidTag> = Html.VoidElement<
  Msg,
  never,
  Html.EventsOf<Tag>,
  HTMLElementTagNameMap[Tag],
  Tag
>;

/**
 * @hime5 plover.design-system.svg-icon-element
 * @stability experimental
 */
export type SvgIconElement<Msg> = Html.SvgElement<Msg, never, SVGSVGElement, "svg">;
