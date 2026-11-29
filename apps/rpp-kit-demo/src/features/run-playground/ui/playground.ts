import { Mount } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import type { OutputValue } from "#/features/run-playground/model/output.ts";
import type { SourceTabValue } from "#/features/run-playground/model/tabs.ts";

import { ConsolePanel } from "./console-panel.ts";
import { GeneratedPanel } from "./generated-panel.ts";
import { PlaygroundMount } from "./playground-mount.ts";
import { SourcePanel } from "./source-panel.ts";
import type { TabHandlers } from "./source-panel.ts";

/** @stability experimental */
export const Playground = <Msg>({
  html,
  tab,
  output,
  onChoose,
  onMove,
  onReport,
}: Readonly<{
  html: Html.H<Msg>;
  tab: SourceTabValue;
  output: OutputValue;
  onReport: (output: OutputValue) => Msg;
}> &
  TabHandlers<Msg>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-col gap-3")
    .onMount(PlaygroundMount().pipe(Mount.map((reported) => onReport(reported))))
    .children(
      html.div
        .class("grid gap-3 lg:h-120 lg:grid-cols-2")
        .children(SourcePanel({ html, tab, onChoose, onMove }), GeneratedPanel(html)),
      ConsolePanel({ html, output }),
    );
