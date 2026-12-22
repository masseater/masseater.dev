import type { ScheduleDetailSchema } from "@masseater.dev/portal-protocol";
import { Link, Text, tones } from "@r_masseater/plover/ui";
import { Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { RUN_LABELS, stateOf } from "#/schedule/runs.ts";

type ScheduleRun = (typeof ScheduleDetailSchema.Type)["runs"][number];

/** @stability experimental */
export const RunState = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<Html.H<Msg>["span"]["attr"]> => {
  const state = stateOf(run);
  return Text(html.span, {
    bold: true,
    ...(state === "waiting" && { tone: tones().destructive }),
  }).children(RUN_LABELS[state]());
};

/** @stability experimental */
export const ThreadLink = <Msg>({
  html,
  run,
}: Readonly<{ html: Html.H<Msg>; run: ScheduleRun }>): ReturnType<
  Html.H<Msg>["a"]["attr"]
> | null =>
  pipe(
    Option.fromNullOr(run.threadUrl),
    Option.map((url) =>
      Link(html, { href: url, tone: tones().primary }).children(messages.text("thread")),
    ),
    Option.getOrNull,
  );
