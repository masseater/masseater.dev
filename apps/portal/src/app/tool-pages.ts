import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { CredentialsPage } from "#/features/credentials/index.ts";
import { HomePage } from "#/features/home/index.ts";
import { MoneyPage } from "#/features/money/index.ts";
import { SchedulePage } from "#/features/schedule/index.ts";
import { SchedulesPage } from "#/features/schedules/index.ts";
import { SearchPage } from "#/features/search/index.ts";
import { SlidesPage } from "#/features/slides/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { described } from "./page-head.ts";

/** @hime5 portal.tool-pages.tool-pages @stability experimental */
export const toolPages: Pick<
  PageMap<typeof AppRoute>,
  "Home" | "Money" | "Slides" | "Credentials" | "Schedules" | "Schedule" | "Search"
> = {
  Home: page(HomePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("持ち主の記録と管理画面の入口です。"),
  }),
  Money: page(MoneyPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("口座と取引から見たお金の流れです。"),
  }),
  Slides: page(SlidesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("作ったスライドの一覧です。"),
  }),
  Credentials: page(CredentialsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("登録している認証情報の一覧です。"),
  }),
  Schedules: page(SchedulesPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("定期タスクの一覧です。"),
  }),
  Schedule: page(SchedulePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("定期タスクの設定と実行の記録です。"),
  }),
  Search: page(SearchPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("記録とメモをまとめて検索します。"),
  }),
};
