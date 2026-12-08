import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Match, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { SloppediaConfig, Target } from "#/config/index.ts";

/** @hime5 sloppedia.wiki-link.link-class */
const LINK_CLASS = "text-wiki-link hover:underline";

const hrefOf = (config: SloppediaConfig, target: Target): string =>
  pipe(
    Match.value(target),
    Match.discriminatorsExhaustive("page")({
      main: () => `${config.basePath}/`,
      categories: () => `${config.basePath}/categories`,
      category: ({ name }) => `${config.basePath}/categories#${encodeURIComponent(name)}`,
      article: ({ slug }) => `${config.basePath}/${encodeURIComponent(slug)}`,
      home: () => Option.match(config.home, { onNone: () => "/", onSome: ({ href }) => href }),
    }),
  );

/** @stability experimental */
export const WikiLink = <Msg>({
  html,
  config,
  target,
  className = LINK_CLASS,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  target: Target;
  className?: string;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "a"> =>
  html.a
    .class(className)
    .attrs({ href: hrefOf(config, target) })
    .children(...children);
