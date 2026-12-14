import { formatDateTime, verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Icon, Page, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  return Page(html.main, { width: "md", gap: "xl", padding: "lg" }).children(
    Stack(html.header, { gap: "sm" }).children(TaskNav({ html, route: controls.route }), ...header),
    ModelFilter({ html, controls: controls.filter }),
    ...children,
    Text(Cluster(html.footer, { gap: "xs" }), { size: "xs", quiet: true }).children(
      Icon(html, { node: Clock, size: "sm" }),
      html.time.attr("datetime", summary.generatedAt).children(updated),
    ),
  );
};
