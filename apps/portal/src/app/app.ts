import { FailedPage } from "@masseater.dev/effect-ui";
import { pages } from "@masseater.dev/plover";
import { Option } from "effect";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import type { AppRouteValue } from "#/shared/routes/index.ts";

import { App } from "./root.ts";
import { titleOf } from "./shell/crumbs.ts";

const SITE = {
  name: SITE_NAME,
  lang: "ja",
  themeColor: "#18181b",
  colorScheme: "light dark",
} as const;

const described =
  (description: string) =>
  (route: AppRouteValue): Readonly<{ title: string; description: string }> => ({
    title: Option.getOrElse(titleOf(route), () => SITE_NAME),
    description,
  });

/** @stability experimental */
export const app = pages({
  root: App,
  routes: AppRoute,
  site: SITE,
  head: (route) =>
    AppRoute.match(route, {
      Home: described("持ち主の記録と管理画面の入口です。"),
      Timeline: described("出来事を時系列で並べた年表です。"),
      Records: described("日々のライフ記録を検索して読みます。"),
      Memos: described("プロジェクトごとの作業メモの一覧です。"),
      Memo: described("作業メモを読み、書き換えます。"),
      Weeks: described("週ごとの振り返りの一覧です。"),
      Profile: described("記録から組み立てた人物像です。"),
      Conversations: described("AI との会話履歴の一覧です。"),
      Conversation: described("AI との会話を 1 件ずつ読みます。"),
      Money: described("口座と取引から見たお金の流れです。"),
      Slides: described("作ったスライドの一覧です。"),
      Credentials: described("登録している認証情報の一覧です。"),
      Schedules: described("定期タスクの一覧です。"),
      Schedule: described("定期タスクの設定と実行の記録です。"),
      Search: described("記録とメモをまとめて検索します。"),
      NotFound: described("このアドレスにはページがありません。"),
      Unknown: described("このアドレスにはページがありません。"),
    }),
  error: FailedPage,
  visibility: "private",
});
