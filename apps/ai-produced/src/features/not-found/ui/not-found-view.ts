import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/shared/config/index.ts";

/** @hime5 ai-produced.not-found-view.not-found-title */
export const NOT_FOUND_TITLE = "ページが見つからない";

/** @hime5 ai-produced.not-found-view.back */
const BACK = "曲の一覧へ戻る";

/** @stability experimental */
export const NotFoundView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main.class("mx-auto flex w-full max-w-2xl flex-col gap-4 px-4 py-16").children(
    html.h1.class("font-display text-2xl").children(NOT_FOUND_TITLE),
    html.a
      .class("text-foreground/70 hover:text-foreground underline underline-offset-4")
      .attrs({ href: `${BASE_PATH}/` })
      .children(BACK),
  );
