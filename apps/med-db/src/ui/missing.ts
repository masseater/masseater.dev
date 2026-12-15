import { Link, Stack, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { AppRoute } from "#/routes/index.ts";

import { PageTitle } from "./page-title.ts";

/** @hime5 med-db.missing.home */
const HOME = AppRoute.print(AppRoute.Home());

/** @stability experimental */
export const Missing = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "lg" }).children(
    PageTitle(html, {
      title: messages.text("missingTitle"),
      description: messages.text("missingDescription"),
    }),
    Text(Link(html, { href: HOME, tone: Tone.primary }), { bold: true }).children(
      messages.text("backHome"),
    ),
  );
