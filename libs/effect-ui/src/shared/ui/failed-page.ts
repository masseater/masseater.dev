import type { Html } from "@effect/ui/html";

import type { HtmlElement } from "#/shared/lib/element-types.ts";

/** @stability experimental */
export const FAILED = "ページを表示できませんでした";

const RETRY = "時間をおいて開き直してください。";

/** @stability experimental */
export const FailedPage = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-xl flex-col gap-3 p-6")
    .children(html.h1.class("text-2xl font-bold").children(FAILED), html.p.children(RETRY));
