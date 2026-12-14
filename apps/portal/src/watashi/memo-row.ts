import { verbatim } from "@masseater.dev/plover";
import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
      Text(html.p, { size: "xs", tone: Tone.destructive }).children(
        messages.text("retractedBecause", { reason: verbatim(reason) }),
      ),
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
      Text(
        Link(html, {
          href: AppRoute.print(
            AppRoute.Memo({ params: { project: memo.project, name: memo.name } }),
          ),
          tone: Tone.primary,
        }),
        { bold: true },
      ).children(verbatim(memo.name)),
      Text(html.p, { size: "sm", quiet: true }).children(verbatim(memo.description)),
      Text(html.p, { size: "xs", quiet: true }).children(verbatim(memo.project)),
      RetractedNote({ html, memo }),
    ],
  }).key(`${memo.project}/${memo.name}`);
