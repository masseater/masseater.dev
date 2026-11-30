import type { Html } from "@effect/ui/html";

import { MemoPage } from "#/pages/memo/index.ts";
import { MemosPage } from "#/pages/memos/index.ts";
import { RecordsPage } from "#/pages/records/index.ts";
import { WeeksPage } from "#/pages/weeks/index.ts";

import { mount } from "./mount-page.ts";
import type { Pages } from "./mount-page.ts";
import type { ShellMessageValue } from "./shell-message.ts";

/** @stability experimental */
export const memoPages = (
  html: Html.H<ShellMessageValue>,
): Pages<"Records" | "Memos" | "Memo" | "Weeks"> => ({
  Records: mount(html, RecordsPage),
  Memos: mount(html, MemosPage),
  Memo: mount(html, MemoPage),
  Weeks: mount(html, WeeksPage),
});
