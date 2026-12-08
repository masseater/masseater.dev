import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { shownTime } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Row } from "#/shared/ui/index.ts";
import type { MemoValue } from "#/shared/watashi/model/memo.ts";

/** @hime5 portal.memo-row.retracted */
const RETRACTED = "取り消し済み";

/** @stability experimental */
export const RetractedNote = <Msg>({
  html,
  memo,
}: Readonly<{ html: Html.H<Msg>; memo: MemoValue }>): HtmlElement<Msg, "p"> | null =>
  pipe(
    Option.fromUndefinedOr(memo.retracted),
    Option.map(({ reason }) =>
      html.p.class("text-destructive/80 text-xs").children(`${RETRACTED} ${reason}`),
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
    lead: shownTime(memo.updatedAt),
    children: [
      RouteLink({
        html,
        routes: AppRoute,
        route: AppRoute.Memo({ params: { project: memo.project, name: memo.name } }),
      })
        .class("text-link font-bold break-words underline underline-offset-3")
        .children(memo.name),
      html.p.class("text-muted-foreground text-sm").children(memo.description),
      html.p.class("text-muted-foreground text-xs").children(memo.project),
      RetractedNote({ html, memo }),
    ],
  }).key(`${memo.project}/${memo.name}`);
