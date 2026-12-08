import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { CHARACTERS } from "@thumb-mosaic/mosaic";
import { Array, Effect, pipe } from "effect";
import { Component, Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/config/index.ts";

/** @hime5 mosaic.mosaic-switcher.nearest */
const NEAREST: ScrollIntoViewOptions = { block: "nearest", inline: "center" };

/** @hime5 mosaic.mosaic-switcher.current */
const CURRENT = "text-foreground font-medium";

/** @hime5 mosaic.mosaic-switcher.other */
const OTHER = "underline underline-offset-2";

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
}: Readonly<{ html: Html.H<Msg>; slug: string; current: boolean }>): HtmlElement<Msg, "a"> => {
  const link = RouteLink({
    html,
    routes: AppRoute,
    route: AppRoute.Mosaic({ params: { slug }, search: {} }),
  })
    .key(slug)
    .children(slug);
  if (current) {
    return link.class(CURRENT).attr("aria-current", "page").onMount(RevealCurrent());
  }
  return link.class(OTHER);
};

/** @stability experimental */
export const MosaicSwitcher = <Msg>({
  html,
  slug,
}: Readonly<{ html: Html.H<Msg>; slug: string }>): HtmlElement<Msg, "nav"> =>
  html.nav
    .class(
      "motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-6 text-muted-foreground bg-background/80 absolute inset-x-2 bottom-14 flex gap-3 overflow-x-auto rounded-md px-2 py-2 text-xs whitespace-nowrap backdrop-blur duration-700 ease-out sm:inset-x-auto sm:right-2 sm:bottom-2 sm:max-h-96 sm:flex-col sm:items-end sm:gap-1 sm:overflow-x-visible sm:overflow-y-auto",
    )
    .children(
      pipe(
        CHARACTERS,
        Array.map((character) =>
          SwitcherLink({ html, slug: character.slug, current: character.slug === slug }),
        ),
      ),
    );
