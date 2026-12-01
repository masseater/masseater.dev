import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { AppRoute } from "#/shared/routes/index.ts";

import { PageTitle } from "./page-title.ts";

const TITLE = "見つかりません";
const DESCRIPTION = "このページは登録されていないか、削除されました。";
const BACK = "トップへ戻る";

const HOME = AppRoute.print(AppRoute.Home());

/** @stability experimental */
export const Missing = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div
    .class("flex flex-col gap-6")
    .children(
      PageTitle(html, { title: TITLE, description: DESCRIPTION }),
      html.a.class("text-primary font-bold underline").attr("href", HOME).children(BACK),
    );
