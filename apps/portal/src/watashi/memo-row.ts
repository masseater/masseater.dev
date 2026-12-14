import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { shownTime } from "#/model/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Row } from "#/ui/index.ts";
import type { MemoValue } from "#/watashi/memo.ts";

/** @stability experimental */
export const RetractedNote = <Msg>({
  html,
  memo,
}: Readonly<{ html: Html.H<Msg>; memo: MemoValue }>): HtmlElement<Msg, "p"> | null =>
  pipe(
    Option.fromUndefinedOr(memo.retracted),
    Option.map(({ reason }) =>
      html.p
        .class("text-destructive/80 text-xs")
        .children(messages.text("retractedBecause", { reason: verbatim(reason) })),
    ),
    Option.getOrNull,
  );

/** @stability experimental */
export const MemoRow = <Msg>({
  html,
  memo,
}: Readonly<{ html: Html.H<Msg>; memo: MemoValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: verbatim(shownTime(memo.updatedAt)),
    children: [
      RouteLink({
        html,
        routes: AppRoute,
        route: AppRoute.Memo({ params: { project: memo.project, name: memo.name } }),
      })
        .class("text-link font-bold break-words underline underline-offset-3")
        .children(verbatim(memo.name)),
      html.p.class("text-muted-foreground text-sm").children(verbatim(memo.description)),
      html.p.class("text-muted-foreground text-xs").children(verbatim(memo.project)),
      RetractedNote({ html, memo }),
    ],
  }).key(`${memo.project}/${memo.name}`);
