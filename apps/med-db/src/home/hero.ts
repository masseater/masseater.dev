import { formatNumber, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import {
  Badge,
  Button,
  ButtonLink,
  Cluster,
  Heading,
  Layers,
  Page,
  Surface,
  Text,
  Tone,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Boolean as Bool, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import { SiteSearch } from "#/ui/index.ts";

import { Danmaku } from "./danmaku-view.ts";

/** @hime5 med-db.hero.control */
const CONTROL = {
  playing: { mark: "❚❚", label: () => messages.text("stopDanmaku") },
  paused: { mark: "▶", label: () => messages.text("playDanmaku") },
} as const;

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
  { href, text }: Readonly<{ href: string; text: LocalizedText }>,
): HtmlElement<Msg, "a"> =>
  ButtonLink(html, { href, variant: "outline", size: "sm" }).children(text);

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
  const count = (pick: (found: Stats) => number): LocalizedText =>
    pipe(
      stats,
      Option.map((found) => formatNumber(pick(found))),
      Option.getOrElse(() => verbatim("-")),
    );
  const partsCount = count((found) => found.parts);
  const videosCount = count((found) => found.videos);
  const songsCount = count((found) => found.songs);
  const peopleCount = count((found) => found.people);
  const parts = Badge(html.span, { tone: Tone.secondary }).children(
    messages.text("statParts", { count: partsCount }),
  );
  return Cluster(html.div, { gap: "sm", justify: "center", align: "center" }).children(
    statLink(html, {
      href: LINKS.videos,
      text: messages.text("statVideos", { count: videosCount }),
    }),
    statLink(html, {
      href: LINKS.songs,
      text: messages.text("statSongs", { count: songsCount }),
    }),
    parts,
    statLink(html, {
      href: LINKS.people,
      text: messages.text("statPeople", { count: peopleCount }),
    }),
  );
};

const panel = <Msg>(html: Html.H<Msg>, stats: Option.Option<Stats>): HtmlElement<Msg, "div"> => {
  const screen = Surface(html.div, { tone: "screen", padding: "lg", gap: "lg" });
  const title = Heading(html, { level: 1, size: "xl" }).children(verbatim(SITE_NAME));
  return Page(html.div, { width: "md", padding: "xl" }).children(
    Text(screen, { align: "center" }).children(title, SiteSearch(html), statChips(html, stats)),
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
  return Cluster(html.div, { gap: "sm", padding: "sm" }).children(
    Button(html, { onPress: toggled, variant: "ghost", size: "sm" }).children(
      html.span.attr("aria-hidden", "true").children(control.mark),
      control.label(),
    ),
  );
};

/** @stability experimental */
export const Hero = <Msg>(
  html: Html.H<Msg>,
  options: HeroOptions<Msg>,
): HtmlElement<Msg, "section"> =>
  Surface(html.section, { tone: "screen", padding: "none", gap: "none" }).children(
    Layers(html.div).children(Danmaku(html, options), panel(html, options.stats)),
    seekBar(html, options),
  );
