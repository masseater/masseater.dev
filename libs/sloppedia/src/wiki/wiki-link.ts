import { Link, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Match, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { SloppediaConfig, Target } from "#/config/index.ts";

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
  quiet = true,
  accent = true,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  config: SloppediaConfig;
  target: Target;
  quiet?: boolean;
  accent?: boolean;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "a"> =>
  Link(html, {
    href: hrefOf(config, target),
    quiet,
    ...(accent && { tone: Tone.primary }),
  }).children(...children);
