import { Match } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { LocalizedText } from "#/i18n/index.ts";
import type { RegisteredTone } from "#/model/index.ts";

import { flagged, numberText, shownWhen, styled } from "./attributed.ts";
import type { Size } from "./attributed.ts";
import type { HtmlElement, VoidHtmlElement } from "./element.ts";

/** @hime5 plover.design-system.levels */
const LEVEL = { h1: 1, h2: 2, h3: 3, h4: 4, h5: 5, h6: 6 } as const;

/**
 * @hime5 plover.design-system.heading-level
 * @stability experimental
 */
export type HeadingLevel = (typeof LEVEL)[keyof typeof LEVEL];

/**
 * @hime5 plover.design-system.heading-element
 * @stability experimental
 */
export type HeadingElement<Msg> =
  | HtmlElement<Msg, "h1">
  | HtmlElement<Msg, "h2">
  | HtmlElement<Msg, "h3">
  | HtmlElement<Msg, "h4">
  | HtmlElement<Msg, "h5">
  | HtmlElement<Msg, "h6">;

/** @hime5 plover.design-system.heading-sizes */
const SIZE_OF: Readonly<Record<keyof typeof LEVEL, Size>> = {
  h1: "xl",
  h2: "lg",
  h3: "md",
  h4: "sm",
  h5: "xs",
  h6: "xs",
};

const tagOf = (level: HeadingLevel): keyof typeof LEVEL =>
  Match.value(level).pipe(
    Match.when(LEVEL.h1, () => "h1" as const),
    Match.when(LEVEL.h2, () => "h2" as const),
    Match.when(LEVEL.h3, () => "h3" as const),
    Match.when(LEVEL.h4, () => "h4" as const),
    Match.when(LEVEL.h5, () => "h5" as const),
    Match.orElse(() => "h6" as const),
  );

const headingTag = <Msg>(html: Html.H<Msg>, tag: keyof typeof LEVEL): HeadingElement<Msg> =>
  html[tag];

/** @stability experimental */
export const Heading = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ level: HeadingLevel; size?: Size; hidden?: boolean }>,
): HeadingElement<Msg> => {
  const tag = tagOf(options.level);
  return styled<HeadingElement<Msg>>(headingTag(html, tag), "heading", {
    "data-size": options.size ?? SIZE_OF[tag],
    "data-visually-hidden": flagged(options.hidden),
  });
};

/** @stability experimental */
export const Link = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    href: string;
    quiet?: boolean;
    external?: boolean;
    tone?: RegisteredTone | undefined;
  }>,
): HtmlElement<Msg, "a"> =>
  styled(html.a, "link", {
    href: options.href,
    "data-tone": options.tone,
    "data-quiet": flagged(options.quiet),
    rel: shownWhen(options.external, "noreferrer"),
    target: shownWhen(options.external, "_blank"),
  });

/**
 * @hime5 plover.design-system.button-variant
 * @stability experimental
 */
export type ButtonVariant = "solid" | "outline" | "ghost";

/**
 * @hime5 plover.design-system.button-size
 * @stability experimental
 */
export type ButtonSize = "sm" | "md" | "lg" | "icon";

/** @stability experimental */
export const ButtonLink = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    href: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    wide?: boolean | undefined;
  }>,
): HtmlElement<Msg, "a"> =>
  styled(html.a, "button", {
    href: options.href,
    "data-variant": options.variant,
    "data-size": options.size,
    "data-wide": flagged(options.wide),
  });

const loadingOf = (priority: "high" | "lazy" | undefined): "eager" | "lazy" => {
  if (priority === "high") {
    return "eager";
  }
  return "lazy";
};

/** @stability experimental */
export const Image = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    src: string;
    alt: LocalizedText;
    frame?: boolean;
    width?: number;
    height?: number;
    priority?: "high" | "lazy";
  }>,
): VoidHtmlElement<Msg, "img"> =>
  styled(html.img, "image", {
    src: options.src,
    alt: options.alt,
    decoding: "async",
    fetchpriority: shownWhen(options.priority === "high", "high"),
    loading: loadingOf(options.priority),
    "data-frame": flagged(options.frame),
    width: numberText(options.width),
    height: numberText(options.height),
  });

/** @stability experimental */
export const PageHeader = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ title: View.Children<Msg, never>; children?: View.Children<Msg, never> }>,
): HtmlElement<Msg, "header"> =>
  styled(html.header, "page-header").children(
    Heading(html, { level: 1 }).children(options.title),
    options.children ?? [],
  );

/** @stability experimental */
export const EmptyState = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ title: LocalizedText }>,
): HtmlElement<Msg, "div"> =>
  styled(html.div, "empty-state").children(html.p.attr("data-text", "").children(options.title));

/** @stability experimental */
export const FailedState = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ title: LocalizedText; children?: View.Children<Msg, never> }>,
): HtmlElement<Msg, "div"> =>
  styled(html.div, "failed-state", { role: "alert" }).children(
    html.p.attrs({ "data-text": "", "data-text-bold": "" }).children(options.title),
    options.children ?? [],
  );
