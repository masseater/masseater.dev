import { FailedPage, NOT_FOUND } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./root.ts";

const SITE = {
  name: SITE_NAME,
  lang: "ja",
  themeColor: "#18181b",
  colorScheme: "light dark",
} as const;

const OWNER = "watashi-mcp の持ち主だけが使う画面です。";

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: (route) =>
    AppRoute.match(route, {
      SignIn: () => ({ title: "ログイン", description: OWNER }),
      Register: () => ({ title: "パスキーの登録", description: OWNER }),
      Consent: () => ({ title: "MCP の許可", description: OWNER }),
      NotFound: () => ({ title: NOT_FOUND, description: OWNER }),
      Unknown: () => ({ title: NOT_FOUND, description: OWNER }),
    }),
  error: FailedPage,
  visibility: "private",
});
