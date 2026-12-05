import { MED_DB_SITE } from "@masseater.dev/cloudflare-account/bucket-site";
import { FailedPage } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";
import { Option } from "effect";

import { listMetas } from "#/entities/catalog/index.ts";
import {
  SEARCH_INDEX_ORIGIN,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_ORIGIN,
} from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./root.ts";

const SITE = { name: SITE_NAME, lang: "ja", themeColor: "#121524", colorScheme: "dark" } as const;

const ADMIN = "メドDB の管理者だけが使う画面です。";

const MISSING = {
  title: "見つかりません",
  description: "このページは登録されていないか、削除されました。",
};

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: (route) =>
    AppRoute.match(route, {
      Home: () => ({ title: SITE_NAME, description: SITE_DESCRIPTION }),
      Search: () => ({ title: "検索", description: listMetas.search.description }),
      Videos: () => ({ title: "メドレー", description: listMetas.videos.description }),
      Songs: () => ({ title: "曲", description: listMetas.songs.description }),
      People: () => ({ title: "担当者", description: listMetas.people.description }),
      Video: ({ params }) => ({
        title: `メドレー ${params.id.toString()}`,
        description: SITE_DESCRIPTION,
      }),
      Song: ({ params }) => ({
        title: `曲 ${params.id.toString()}`,
        description: SITE_DESCRIPTION,
      }),
      Person: ({ params }) => ({
        title: `担当者 ${params.id.toString()}`,
        description: SITE_DESCRIPTION,
      }),
      SignIn: () => ({ title: "管理者ログイン", description: ADMIN }),
      Register: () => ({ title: "管理者の登録", description: ADMIN }),
      Consent: () => ({ title: "MCP の許可", description: ADMIN }),
      NotFound: () => MISSING,
      Unknown: () => MISSING,
    }),
  error: FailedPage,
  visibility: {
    origin: SITE_ORIGIN,
    image: "/icon-512.png",
    indexed: Option.isSome(SEARCH_INDEX_ORIGIN),
  },
  csp: MED_DB_SITE.sources,
  published: true,
});
