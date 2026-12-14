import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import {
  Badge,
  Band,
  Cluster,
  Link,
  NavigationLinks,
  Sticky,
  Text,
  Tone,
  Visible,
} from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Predicate, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { SITE_NAME } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";
import type { AppRouteType } from "#/routes/index.ts";
import { SiteSearch } from "#/ui/index.ts";

/** @hime5 med-db.site-header.play-mark */
const PLAY_MARK = "▶";

/** @hime5 med-db.site-header.nav-item */
type NavItem = Readonly<{
  tags: readonly AppRouteType["_tag"][];
  label: LocalizedText;
  href: string;
}>;

const navItems = (): readonly NavItem[] => [
  {
    tags: ["Videos", "Video"],
    label: messages.text("videosTitle"),
    href: AppRoute.print(AppRoute.Videos({ search: {} })),
  },
  {
    tags: ["Songs", "Song"],
    label: messages.text("songsTitle"),
    href: AppRoute.print(AppRoute.Songs({ search: {} })),
  },
  {
    tags: ["People", "Person"],
    label: messages.text("peopleTitle"),
    href: AppRoute.print(AppRoute.People({ search: {} })),
  },
];

const logo = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> =>
  Link(html, { href: AppRoute.print(AppRoute.Home()), quiet: true })
    .attr("aria-label", messages.text("toTop"))
    .children(
      Cluster(html.span, { gap: "sm", nowrap: true }).children(
        Badge(html.span, { tone: Tone.primary }).attr("aria-hidden", "true").children(PLAY_MARK),
        Text(html.span, { display: true, size: "lg" }).children(verbatim(SITE_NAME)),
      ),
    );

const isActive = ({ tags }: NavItem, route: AppRouteType): boolean =>
  pipe(
    tags,
    Arr.some((tag) => Predicate.isTagged(route, tag)),
  );

const nav = <Msg>(html: Html.H<Msg>, route: AppRouteType): View.Child<Msg> =>
  NavigationLinks(html, {
    view: (links) =>
      Text(links.root(html.nav), { size: "sm", bold: true })
        .attr("aria-label", messages.text("lists"))
        .children(
          links.list(html.ul).children(
            pipe(
              navItems(),
              Arr.map((item) =>
                links
                  .item(html.li)
                  .key(item.href)
                  .children(
                    links
                      .link({
                        element: html.a.attr("href", item.href),
                        active: isActive(item, route),
                      })
                      .children(item.label),
                  ),
              ),
            ),
          ),
        ),
  });

const search = <Msg>(html: Html.H<Msg>, route: AppRouteType): HtmlElement<Msg, "search"> => {
  const form = SiteSearch(html);
  if (Predicate.isTagged(route, "Home")) {
    return Visible(form, { from: "sm" });
  }
  return form;
};

/** @stability experimental */
export const SiteHeader = <Msg>(
  html: Html.H<Msg>,
  route: AppRouteType,
): HtmlElement<Msg, "header"> =>
  Sticky(Band(html.header), { offset: "none" }).children(
    Cluster(html.div, { gap: "lg" }).children(logo(html), nav(html, route)),
    search(html, route),
  );

/** @stability experimental */
export const SiteFooter = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "footer"> =>
  Text(Band(html.footer, { edge: "start" }), { quiet: true, size: "sm" }).children(
    verbatim(SITE_NAME),
  );
