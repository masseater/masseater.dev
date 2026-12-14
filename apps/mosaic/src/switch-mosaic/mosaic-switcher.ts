import { Link, List, Overlay, Scroller, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Effect, pipe } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/config/index.ts";

/** @hime5 mosaic.mosaic-switcher.nearest */
const NEAREST: ScrollIntoViewOptions = { block: "nearest", inline: "center" };

const RevealCurrent = Mount.make("RevealCurrent", {}, (link: HTMLAnchorElement) =>
  Effect.sync(() => {
    link.scrollIntoView(NEAREST);
    return Component.noop;
  }),
);

const SwitcherLink = <Msg>({
  html,
  slug,
  current,
}: Readonly<{ html: Html.H<Msg>; slug: string; current: boolean }>): HtmlElement<Msg, "li"> => {
  const link = Link(html, {
    href: AppRoute.print(AppRoute.Mosaic({ params: { slug }, search: {} })),
  });
  if (current) {
    return html.li
      .key(slug)
      .children(
        Text(link, { bold: true })
          .attr("aria-current", "page")
          .onMount(RevealCurrent())
          .children(slug),
      );
  }
  return html.li.key(slug).children(Text(link, { quiet: true }).children(slug));
};

/** @stability experimental */
export const MosaicSwitcher = <Msg>({
  html,
  slug,
}: Readonly<{ html: Html.H<Msg>; slug: string }>): HtmlElement<Msg, "nav"> =>
  Text(
    Overlay(Scroller(Surface(html.nav, { padding: "sm" }), { maxHeight: "xs" }), {
      at: "bottom-end",
    }),
    {
      size: "xs",
      align: "end",
    },
  ).children(
    List(html.ul, { gap: "xs" }).children(
      pipe(
        CHARACTERS,
        Array.map((character) =>
          SwitcherLink({ html, slug: character.slug, current: character.slug === slug }),
        ),
      ),
    ),
  );
