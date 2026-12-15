import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RUN_LABELS, stateOf } from "#/schedule/runs.ts";

/** @stability experimental */
export const RunState = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "span"> => {
  const state = stateOf(run);
  return Text(html.span, {
    bold: true,
    ...(state === "waiting" && { tone: Tone.destructive }),
  }).children(RUN_LABELS[state]());
};

/** @stability experimental */
export const ThreadLink = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "a"> | null =>
  pipe(
    Option.fromNullOr(run.threadUrl),
    Option.map((url) =>
      Link(html, { href: url, tone: Tone.primary }).children(messages.text("thread")),
    ),
    Option.getOrNull,
  );
