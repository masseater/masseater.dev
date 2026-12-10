import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/**
 * @hime5 effect-ui.failed-page.failed
 * @stability experimental
 */
export const FAILED = "ページを表示できませんでした";

/** @hime5 effect-ui.failed-page.retry */
const RETRY = "時間をおいて開き直してください。";

/** @stability experimental */
export const FailedPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-xl flex-col gap-3 p-6")
    .children(html.h1.class("text-2xl font-bold").children(FAILED), html.p.children(RETRY));
