import { Grid, Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { OutputValue } from "#/run-playground/output.ts";
import type { SourceTabValue } from "#/run-playground/tabs.ts";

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
  Stack(html.section, { gap: "sm" })
    .onMount(PlaygroundMount().pipe(Mount.map((reported) => onReport(reported))))
    .children(
      Grid(html.div, { columns: 2, gap: "sm" }).children(
        SourcePanel({ html, tab, onChoose, onMove }),
        GeneratedPanel(html),
      ),
      ConsolePanel({ html, output }),
    );
