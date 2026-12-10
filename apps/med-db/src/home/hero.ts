import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Boolean as Bool, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { SITE_NAME } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { KeywordForm } from "#/ui/index.ts";

import { Danmaku } from "./danmaku-view.ts";

/** @hime5 med-db.hero.control */
const CONTROL = {
  playing: { mark: "❚❚", label: "弾幕を止める" },
  paused: { mark: "▶", label: "弾幕を流す" },
} as const;

/** @hime5 med-db.hero.chip */
const CHIP =
  "bg-background/70 hover:border-primary rounded-full border px-4 py-1.5 text-sm font-bold backdrop-blur transition-colors";

/** @hime5 med-db.hero.search-label */
const SEARCH_LABEL = "曲・メドレー・担当者";

/**
 * @hime5 med-db.hero.stats
 * @stability experimental
 */
export type Stats = Readonly<{ videos: number; songs: number; parts: number; people: number }>;

/** @stability experimental */
export type HeroOptions<Msg> = Readonly<{
  songTitles: readonly string[];
  stats: Option.Option<Stats>;
  playing: boolean;
  toggled: Msg;
}>;

const statLink = <Msg>(
  html: Html.H<Msg>,
  { href, text }: Readonly<{ href: string; text: string }>,
): HtmlElement<Msg, "a"> => html.a.class(CHIP).attr("href", href).children(text);

/** @hime5 med-db.hero.links */
const LINKS = {
  videos: AppRoute.print(AppRoute.Videos({ search: {} })),
  songs: AppRoute.print(AppRoute.Songs({ search: {} })),
  people: AppRoute.print(AppRoute.People({ search: {} })),
} as const;

const statChips = <Msg>(
  html: Html.H<Msg>,
  stats: Option.Option<Stats>,
): HtmlElement<Msg, "div"> => {
  const count = (pick: (found: Stats) => number): string =>
    pipe(
      stats,
      Option.map((found) => pick(found).toString()),
      Option.getOrElse(() => "-"),
    );
  const parts = html.span.class(CHIP).children(`パート ${count((found) => found.parts)}`);
  return html.div
    .class("flex flex-wrap justify-center gap-2")
    .children(
      statLink(html, { href: LINKS.videos, text: `メドレー ${count((found) => found.videos)}` }),
      statLink(html, { href: LINKS.songs, text: `曲 ${count((found) => found.songs)}` }),
      parts,
      statLink(html, { href: LINKS.people, text: `担当者 ${count((found) => found.people)}` }),
    );
};

const panel = <Msg>(html: Html.H<Msg>, stats: Option.Option<Stats>): HtmlElement<Msg, "div"> => {
  const form = KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: SEARCH_LABEL,
    keyword: "",
  });
  return html.div
    .class(
      "bg-screen/90 sm:bg-screen/60 flex w-full max-w-3xl flex-col items-center gap-5 px-4 py-8 text-center backdrop-blur-sm sm:rounded-xl sm:px-8",
    )
    .children(
      html.h1
        .class("font-display text-shadow-comment text-4xl leading-tight sm:text-6xl")
        .children(SITE_NAME),
      html.div.class("w-full max-w-xl").children(form),
      statChips(html, stats),
    );
};

const seekBar = <Msg>(
  html: Html.H<Msg>,
  { playing, toggled }: Pick<HeroOptions<Msg>, "playing" | "toggled">,
): HtmlElement<Msg, "div"> => {
  const control = Bool.match(playing, {
    onTrue: () => CONTROL.playing,
    onFalse: () => CONTROL.paused,
  });
  const mark = html.span.attr("aria-hidden", "true").children(control.mark);
  const progress = html.span.class("bg-primary block h-full w-3/5 rounded-full");
  return html.div
    .class(
      "bg-screen text-muted-foreground relative flex items-center gap-3 border-t px-4 py-2 text-xs",
    )
    .children(
      html.button
        .class(
          "hover:text-foreground -m-1.5 flex size-6 items-center justify-center rounded-full transition-colors",
        )
        .attrs({ type: "button", "aria-label": control.label })
        .on("click", toggled)
        .children(mark),
      html.span
        .class("bg-secondary h-1.5 flex-1 rounded-full")
        .attr("aria-hidden", "true")
        .children(progress),
    );
};

/** @stability experimental */
export const Hero = <Msg>(
  html: Html.H<Msg>,
  options: HeroOptions<Msg>,
): HtmlElement<Msg, "section"> => {
  const center = html.div
    .class("relative flex justify-center py-10 sm:px-4 sm:py-20")
    .children(panel(html, options.stats));
  const screen = html.div.class("relative").children(Danmaku(html, options), center);
  return html.section
    .class("bg-screen overflow-hidden rounded-xl border")
    .children(screen, seekBar(html, options));
};
