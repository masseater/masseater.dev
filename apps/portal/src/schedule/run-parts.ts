import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RUN_LABELS, stateOf } from "#/schedule/runs.ts";
import type { RunState as RunStateValue } from "#/schedule/runs.ts";

const toneOf = (state: RunStateValue): "destructive" | undefined => {
  if (state === "waiting") {
    return "destructive";
  }
  return undefined;
};

/** @stability experimental */
export const RunState = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): HtmlElement<Msg, "span"> =>
  Text(html.span, { bold: true, tone: toneOf(stateOf(run)) }).children(RUN_LABELS[stateOf(run)]());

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
