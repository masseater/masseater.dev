import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { AppRoute } from "#/shared/routes/index.ts";

import { PageTitle } from "./page-title.ts";

/** @hime5 med-db.missing.title */
const TITLE = "見つかりません";

/** @hime5 med-db.missing.description */
const DESCRIPTION = "このページは登録されていないか、削除されました。";

/** @hime5 med-db.missing.back */
const BACK = "トップへ戻る";

/** @hime5 med-db.missing.home */
const HOME = AppRoute.print(AppRoute.Home());

/** @stability experimental */
export const Missing = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col gap-6")
    .children(
      PageTitle(html, { title: TITLE, description: DESCRIPTION }),
      html.a.class("text-primary font-bold underline").attr("href", HOME).children(BACK),
    );
