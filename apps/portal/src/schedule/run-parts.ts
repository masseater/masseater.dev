import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RUN_LABELS, stateOf } from "#/schedule/runs.ts";

/** @stability experimental */
export const RunState = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "span"> =>
  html.span
    .class("data-[state=waiting]:text-destructive font-bold")
    .attr("data-state", stateOf(run))
    .children(RUN_LABELS[stateOf(run)]());

/** @stability experimental */
export const ThreadLink = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "a"> | null =>
  pipe(
    Option.fromNullOr(run.threadUrl),
    Option.map((url) =>
      html.a
        .class("text-link underline underline-offset-3")
        .attr("href", url)
        .children(messages.text("thread")),
    ),
    Option.getOrNull,
  );
