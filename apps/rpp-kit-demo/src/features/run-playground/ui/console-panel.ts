import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";

import { Output } from "#/features/run-playground/model/output.ts";
import type { Entry, OutputValue } from "#/features/run-playground/model/output.ts";
import { playground } from "#/shared/config/index.ts";

import { Panel, PanelBody, PanelLabel } from "./panel.ts";

const KIND_CLASS = {
  log: "text-foreground",
  warn: "text-warning",
  error: "text-destructive",
  type: "text-destructive",
} as const satisfies Record<Entry["kind"], string>;

const entriesOf = (output: OutputValue): readonly Entry[] =>
  Output.match(output, {
    Pending: (): readonly Entry[] => [],
    Ran: ({ entries }) => entries,
  });

const ConsoleLine = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(String(entry.id))
    .class("border-border border-b px-4 py-1 whitespace-pre-wrap", KIND_CLASS[entry.kind])
    .children(entry.text);

const consoleLines = <Msg>({
  html,
  output,
}: Readonly<{ html: Html.H<Msg>; output: OutputValue }>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    entriesOf(output),
    Arr.map((entry) => ConsoleLine({ html, entry })),
  );

const ConsoleView = <Msg>({
  html,
  output,
}: Readonly<{ html: Html.H<Msg>; output: OutputValue }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("h-full overflow-auto font-mono text-xs")
    .attr("role", "log")
    .children(
      html.ol.attr("role", "list").children(consoleLines({ html, output })),
      html.p
        .class("text-muted-foreground px-4 py-2", Output.is("Ran")(output) && "hidden")
        .children(playground.output.pending),
    );

/** @stability experimental */
export const ConsolePanel = <Msg>({
  html,
  output,
}: Readonly<{ html: Html.H<Msg>; output: OutputValue }>): HtmlElement<Msg, "div"> =>
  Panel({
    html,
    className: "max-h-96",
    children: [
      PanelLabel({ html, label: playground.panes.console, note: Option.none() }),
      PanelBody({ html, children: [ConsoleView({ html, output })] }),
    ],
  });
