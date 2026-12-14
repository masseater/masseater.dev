import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Function, Option, pipe } from "effect";
import { Command } from "effect/ui";
import type { Component } from "effect/ui";
import { Html, HtmlCommand } from "effect/ui/html";

import { playground } from "#/config/index.ts";
import { SOURCE_TABS, tabAfterKey } from "#/run-playground/tabs.ts";
import type { SourceTabValue } from "#/run-playground/tabs.ts";

import { Pane } from "./pane.ts";
import { Panel, PanelBody } from "./panel.ts";

/** @hime5 rpp-kit-demo.source-panel.source-tab-ref */
const SourceTabRef = Html.ref("SourceTab", "button");

/** @hime5 rpp-kit-demo.source-panel.focusable */
const FOCUSABLE = "0";

/** @hime5 rpp-kit-demo.source-panel.skipped */
const SKIPPED = "-1";

const tabIndexOf = (active: boolean): string => {
  if (active) {
    return FOCUSABLE;
  }
  return SKIPPED;
};

/** @stability experimental */
export type TabHandlers<Msg> = Readonly<{
  onChoose: (tab: SourceTabValue) => Msg;
  onMove: (tab: SourceTabValue) => Msg;
}>;

/** @stability experimental */
export type TabInput<Msg> = Readonly<{ html: Html.H<Msg>; tab: SourceTabValue }> & TabHandlers<Msg>;

/**
 * @hime5 rpp-kit-demo.source-panel.focus-tab
 * @stability experimental
 */
export type FocusTab = Command.Mapped<
  Command.Issued<HtmlCommand.Found, never, HtmlCommand.Found, "Effect">,
  Component.Noop
>;

/** @stability experimental */
export const focusSourceTab = (tab: SourceTabValue): FocusTab =>
  HtmlCommand.focus(SourceTabRef.at(tab), Function.identity).pipe(Command.asNoop);

const TabButton = <Msg>({
  html,
  tab,
  name,
  onChoose,
  onMove,
}: TabInput<Msg> & Readonly<{ name: SourceTabValue }>): HtmlElement<Msg, "button"> =>
  html.button
    .key(name)
    .ref(SourceTabRef.at(name))
    .id(html.id("source-tab", name))
    .attr("type", "button")
    .attr("role", "tab")
    .attr("aria-selected", `${tab === name}`)
    .attr("tabindex", tabIndexOf(tab === name))
    .class(
      "text-muted-foreground aria-selected:border-primary aria-selected:text-foreground -mb-px border-b-2 border-transparent px-3 py-2 font-mono text-xs",
    )
    .on("click", onChoose(name))
    .on(
      "keydown",
      ({ key }) =>
        tabAfterKey({ key, current: tab }).pipe(Option.map(onMove), Option.getOrUndefined),
      { preventDefault: true },
    )
    .children(verbatim(playground.panes[name]));

const TabPane = <Msg>({
  html,
  tab,
  name,
}: Readonly<{ html: Html.H<Msg>; tab: SourceTabValue; name: SourceTabValue }>): HtmlElement<
  Msg,
  "div"
> =>
  html.div
    .key(name)
    .attr("role", "tabpanel")
    .attr("aria-labelledby", html.id("source-tab", name))
    .class("h-full min-h-0", tab !== name && "hidden")
    .children(Pane({ html, name }));

const tabButtons = <Msg>(input: TabInput<Msg>): readonly HtmlElement<Msg, "button">[] =>
  pipe(
    SOURCE_TABS,
    Arr.map((name) => TabButton({ ...input, name })),
  );

const tabPanes = <Msg>({ html, tab }: TabInput<Msg>): readonly HtmlElement<Msg, "div">[] =>
  pipe(
    SOURCE_TABS,
    Arr.map((name) => TabPane({ html, tab, name })),
  );

/** @stability experimental */
export const SourcePanel = <Msg>(input: TabInput<Msg>): HtmlElement<Msg, "div"> =>
  Panel({
    html: input.html,
    className: "h-96 lg:h-auto",
    children: [
      input.html.div
        .class("border-border flex border-b px-1")
        .attr("role", "tablist")
        .children(tabButtons(input)),
      PanelBody({
        html: input.html,
        children: tabPanes(input),
      }),
    ],
  });
