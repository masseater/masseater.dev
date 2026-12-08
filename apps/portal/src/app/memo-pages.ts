import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { MemoPage } from "#/features/memo/index.ts";
import { MemosPage } from "#/features/memos/index.ts";
import { RecordsPage } from "#/features/records/index.ts";
import { WeeksPage } from "#/features/weeks/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { described } from "./page-head.ts";

/** @hime5 portal.memo-pages.memo-pages @stability experimental */
export const memoPages: Pick<PageMap<typeof AppRoute>, "Records" | "Memos" | "Memo" | "Weeks"> = {
  Records: page(RecordsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("日々のライフ記録を検索して読みます。"),
  }),
  Memos: page(MemosPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("プロジェクトごとの作業メモの一覧です。"),
  }),
  Memo: page(MemoPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("作業メモを読み、書き換えます。"),
  }),
  Weeks: page(WeeksPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("週ごとの振り返りの一覧です。"),
  }),
};
