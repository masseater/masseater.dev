import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Boolean as Bool, Predicate, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { SITE_NAME } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { AppRouteType } from "#/routes/index.ts";
import { KeywordForm } from "#/ui/index.ts";

/** @hime5 med-db.site-header.play-mark */
const PLAY_MARK = "▶";

/** @hime5 med-db.site-header.label-search */
const LABEL_SEARCH = "曲・メドレー・担当者";

/** @hime5 med-db.site-header.nav-item */
type NavItem = Readonly<{ tags: readonly AppRouteType["_tag"][]; label: string; href: string }>;

/** @hime5 med-db.site-header.nav */
const NAV: readonly NavItem[] = [
  {
    tags: ["Videos", "Video"],
    label: "メドレー",
    href: AppRoute.print(AppRoute.Videos({ search: {} })),
  },
  { tags: ["Songs", "Song"], label: "曲", href: AppRoute.print(AppRoute.Songs({ search: {} })) },
  {
    tags: ["People", "Person"],
    label: "担当者",
    href: AppRoute.print(AppRoute.People({ search: {} })),
  },
];

/** @hime5 med-db.site-header.link */
const LINK =
  "text-muted-foreground hover:bg-secondary hover:text-foreground rounded-full px-3 py-1.5 text-sm font-bold transition-colors";

/** @hime5 med-db.site-header.active */
const ACTIVE = "bg-secondary text-foreground";

/** @hime5 med-db.site-header.mark */
const MARK =
  "bg-primary text-primary-foreground flex size-8 -rotate-6 items-center justify-center rounded-lg text-sm";

const logo = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "a"> => {
  const mark = html.span.class(MARK).attr("aria-hidden", "true").children(PLAY_MARK);
  const name = html.span.class("font-display text-xl tracking-wide").children(SITE_NAME);
  return html.a
    .attrs({ href: AppRoute.print(AppRoute.Home()), "aria-label": "トップへ" })
    .children(html.span.class("flex items-center gap-2").children(mark, name));
};

const isActive = ({ tags }: NavItem, route: AppRouteType): boolean =>
  pipe(
    tags,
    Arr.some((tag) => Predicate.isTagged(route, tag)),
  );

const navLink = <Msg>(
  html: Html.H<Msg>,
  { item, active }: Readonly<{ item: NavItem; active: boolean }>,
): HtmlElement<Msg, "a"> =>
  html.a
    .key(item.label)
    .class(LINK, Bool.match(active, { onTrue: () => ACTIVE, onFalse: () => "" }))
    .attrs({
      href: item.href,
      "aria-current": Bool.match(active, {
        onTrue: () => "page" as const,
        onFalse: () => "false" as const,
      }),
    })
    .children(item.label);

const nav = <Msg>(html: Html.H<Msg>, route: AppRouteType): HtmlElement<Msg, "nav"> => {
  const links = pipe(
    NAV,
    Arr.map((item) => navLink(html, { item, active: isActive(item, route) })),
  );
  return html.nav.class("flex gap-1").attr("aria-label", "一覧").children(links);
};

const searchPlace = (route: AppRouteType): string =>
  Bool.match(Predicate.isTagged(route, "Home"), {
    onTrue: () => "hidden sm:ml-auto sm:block sm:w-72",
    onFalse: () => "w-full sm:ml-auto sm:w-72",
  });

const search = <Msg>(html: Html.H<Msg>, route: AppRouteType): HtmlElement<Msg, "div"> => {
  const form = KeywordForm(html, {
    action: AppRoute.print(AppRoute.Search({ search: {} })),
    label: LABEL_SEARCH,
    keyword: "",
  });
  return html.div.class(searchPlace(route)).children(form);
};

/** @stability experimental */
export const SiteHeader = <Msg>(
  html: Html.H<Msg>,
  route: AppRouteType,
): HtmlElement<Msg, "header"> => {
  const bar = html.div
    .class(
      "mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3 sm:justify-start",
    )
    .children(logo(html), nav(html, route), search(html, route));
  return html.header
    .class("bg-background/85 sticky top-0 z-10 border-b backdrop-blur")
    .children(bar);
};

/** @stability experimental */
export const SiteFooter = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "footer"> => {
  const inner = html.div
    .class("text-muted-foreground mx-auto max-w-6xl px-4 py-8 text-sm")
    .children(SITE_NAME);
  return html.footer.class("mt-16 border-t").attr("data-slot", "page-footer").children(inner);
};
