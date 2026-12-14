import { List, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { Output } from "#/run-playground/output.ts";
import type { Entry, OutputValue } from "#/run-playground/output.ts";

import { Panel, PanelBody, PanelLabel } from "./panel.ts";

/** @hime5 rpp-kit-demo.console-panel.kind-tone */
const KIND_TONE = {
  log: undefined,
  warn: "warning",
  error: "destructive",
  type: "destructive",
} as const satisfies Record<Entry["kind"], "warning" | "destructive" | undefined>;

const entriesOf = (output: OutputValue): readonly Entry[] =>
  Output.match(output, {
    Pending: (): readonly Entry[] => [],
    Ran: ({ entries }) => entries,
  });

const ConsoleLine = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "li"> =>
  Text(html.li.key(String(entry.id)), { tone: KIND_TONE[entry.kind], preserve: true }).children(
    entry.text,
  );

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
  Text(Stack(html.div, { gap: "xs", padding: "sm" }), { size: "xs", mono: true })
    .attr("role", "log")
    .children(
      List(html.ol, { gap: "xs" })
        .attrs({ role: "list", translate: "no" })
        .children(consoleLines({ html, output })),
      ...pipe(
        Option.liftPredicate(output, (shown) => !Output.is("Ran")(shown)),
        Option.map(() => Text(html.p, { quiet: true }).children(messages.text("pending"))),
        Option.toArray,
      ),
    );

/** @stability experimental */
export const ConsolePanel = <Msg>({
  html,
  output,
}: Readonly<{ html: Html.H<Msg>; output: OutputValue }>): HtmlElement<Msg, "div"> =>
  Panel({
    html,
    height: { maxHeight: "md" },
    children: [
      PanelLabel({ html, label: messages.text("console"), note: Option.none() }),
      PanelBody({ html, children: [ConsoleView({ html, output })] }),
    ],
  });
