import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { MemoPage } from "#/memo/index.ts";
import { MemosPage } from "#/memos/index.ts";
import { RecordsPage } from "#/records/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { WeeksPage } from "#/weeks/index.ts";

import { described } from "./page-head.ts";

/**
 * @hime5 portal.memo-pages.memo-pages
 * @stability experimental
 */
export const memoPages: Pick<PageMap<typeof AppRoute>, "Records" | "Memos" | "Memo" | "Weeks"> = {
  Records: page(RecordsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descRecords")),
  }),
  Memos: page(MemosPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descMemos")),
  }),
  Memo: page(MemoPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descMemo")),
  }),
  Weeks: page(WeeksPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descWeeks")),
  }),
};
