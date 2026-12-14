import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

import { PageTitle } from "./page-title.ts";

/** @hime5 med-db.missing.home */
const HOME = AppRoute.print(AppRoute.Home());

/** @stability experimental */
export const Missing = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-6").children(
    PageTitle(html, {
      title: messages.text("missingTitle"),
      description: messages.text("missingDescription"),
    }),
    html.a
      .class("text-primary font-bold underline")
      .attr("href", HOME)
      .children(messages.text("backHome")),
  );
