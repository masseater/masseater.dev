import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { DateTime, Option, String as Str, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Clock } from "lucide";

import { summary, TaskNav } from "#/benchmark/index.ts";
import { ModelFilter } from "#/filter-models/index.ts";
import type { PageControls } from "#/page-shell/controls.ts";

/** @hime5 decision-bench.page-shell.time-digits */
const TIME_DIGITS = 2;

const padTime = (value: number): string => pipe(value.toString(), Str.padStart(TIME_DIGITS, "0"));

const formatUpdatedAt = (iso: string): string =>
  pipe(
    DateTime.make(iso),
    Option.map((time) => {
      const { hour, minute } = DateTime.toPartsUtc(time);
      return `${DateTime.formatIsoDateUtc(time)} ${padTime(hour)}:${padTime(minute)} UTC`;
    }),
    Option.getOrElse(() => iso),
  );

/** @hime5 decision-bench.page-shell.updated-at */
const updatedAt = formatUpdatedAt(summary.generatedAt);

/** @stability experimental */
export const PageShell = <Msg>({
  html,
  controls,
  header,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  controls: PageControls<Msg>;
  header: View.Children<Msg, never>;
  children: View.Children<Msg, never>;
}>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex w-full max-w-4xl flex-col gap-12 px-4 py-8 sm:px-8")
    .children(
      html.header
        .class("flex flex-col gap-3")
        .children(TaskNav({ html, route: controls.route }), ...header),
      ModelFilter({ html, controls: controls.filter }),
      ...children,
      html.footer
        .class("text-muted-foreground flex items-center gap-2 text-xs [&>svg]:size-3")
        .children(
          Icon({ html, node: Clock }),
          html.time.attr("datetime", summary.generatedAt).children(updatedAt),
        ),
    );
