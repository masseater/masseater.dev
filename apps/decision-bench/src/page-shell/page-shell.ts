import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { formatDateTime, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { DateTime, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Clock } from "lucide";

import { summary, TaskNav } from "#/benchmark/index.ts";
import { ModelFilter } from "#/filter-models/index.ts";
import type { PageControls } from "#/page-shell/controls.ts";

const updatedAt = (iso: string): LocalizedText =>
  pipe(
    DateTime.make(iso),
    Option.map((time) =>
      formatDateTime(time, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" }),
    ),
    Option.getOrElse(() => verbatim(iso)),
  );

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
}>): HtmlElement<Msg, "main"> => {
  const updated = updatedAt(summary.generatedAt);
  return html.main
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
          html.time.attr("datetime", summary.generatedAt).children(updated),
        ),
    );
};
