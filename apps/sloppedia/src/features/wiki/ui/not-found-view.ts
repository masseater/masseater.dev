import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { BASE_PATH } from "#/shared/config/index.ts";

/** @hime5 sloppedia.not-found-view.title */
const TITLE = "ページが見つからない";

/** @hime5 sloppedia.not-found-view.message */
const MESSAGE = "URL が間違っているか、記事が移動した可能性がある。";

/** @hime5 sloppedia.not-found-view.back */
const BACK = "メインページへ戻る";

/** @stability experimental */
export const NotFoundView = <Msg>({
  html,
}: Readonly<{ html: Html.H<Msg> }>): HtmlElement<Msg, "main"> =>
  html.main.class("mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-6").children(
    html.h1.class("font-serif text-2xl").children(TITLE),
    html.p.children(MESSAGE),
    html.a
      .class("text-wiki-link hover:underline")
      .attrs({ href: `${BASE_PATH}/` })
      .children(BACK),
  );
