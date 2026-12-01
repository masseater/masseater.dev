import { Head } from "@effect/ui";
import { HtmlHead } from "@effect/ui/html";
import { pageTitleOf, siteHead } from "@masseater.dev/effect-ui";
import { Option } from "effect";

import { homeMeta, listMetas, metaHead } from "#/entities/catalog/index.ts";
import { SEARCH_INDEX_ORIGIN, SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteType } from "#/shared/routes/index.ts";

const robots = Option.match(SEARCH_INDEX_ORIGIN, {
  onNone: () => [HtmlHead.meta({ name: "robots", content: "noindex" })],
  onSome: (): readonly HtmlHead.Entry[] => [],
});

const root = siteHead({
  name: SITE_NAME,
  extra: [
    HtmlHead.meta({ name: "color-scheme", content: "dark" }),
    HtmlHead.link({ rel: "apple-touch-icon", href: "/apple-touch-icon.png" }),
    ...robots,
  ],
});

const titled = (title: string): readonly HtmlHead.Entry[] => [
  Head.title(pageTitleOf({ name: SITE_NAME, titleSeparator: " | " }, Option.some(title))),
];

const NO_ENTRIES: readonly HtmlHead.Entry[] = [];

const routeEntries = (route: AppRouteType): readonly HtmlHead.Entry[] =>
  AppRoute.match(route, {
    Home: () => metaHead(homeMeta),
    Search: () => metaHead(listMetas.search),
    Videos: () => metaHead(listMetas.videos),
    Songs: () => metaHead(listMetas.songs),
    People: () => metaHead(listMetas.people),
    Video: () => NO_ENTRIES,
    Song: () => NO_ENTRIES,
    Person: () => NO_ENTRIES,
    SignIn: () => titled("管理者ログイン"),
    Register: () => titled("管理者の登録"),
    Consent: () => titled("MCP の許可"),
    NotFound: () => titled("見つかりません"),
    Unknown: () => titled("見つかりません"),
  });

/** @stability experimental */
export const headOf = (route: AppRouteType): readonly HtmlHead.Entry[] => [
  ...root,
  ...routeEntries(route),
];
