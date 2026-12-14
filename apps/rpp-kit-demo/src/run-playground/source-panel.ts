import { verbatim } from "@masseater.dev/plover";
import { Button, Cluster, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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

const variantOf = (active: boolean): "solid" | "ghost" => {
  if (active) {
    return "solid";
  }
  return "ghost";
};

const hiddenOf = (hidden: boolean): string | undefined => {
  if (hidden) {
    return "";
  }
  return undefined;
};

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
}: TabInput<Msg> & Readonly<{ name: SourceTabValue }>) =>
  Text(Button(html, { onPress: onChoose(name), variant: variantOf(tab === name), size: "sm" }), {
    mono: true,
  })
    .key(name)
    .ref(SourceTabRef.at(name))
    .id(html.id("source-tab", name))
    .attr("role", "tab")
    .attr("aria-selected", `${tab === name}`)
    .attr("tabindex", tabIndexOf(tab === name))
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
  Stack(html.div.key(name), { gap: "none" })
    .attrs({
      role: "tabpanel",
      "aria-labelledby": html.id("source-tab", name),
      hidden: hiddenOf(tab !== name),
    })
    .children(Pane({ html, name }));

const tabButtons = <Msg>(input: TabInput<Msg>) =>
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
    height: { height: "lg" },
    children: [
      Cluster(input.html.div, { gap: "xs", padding: "xs" })
        .attr("role", "tablist")
        .children(tabButtons(input)),
      PanelBody({
        html: input.html,
        children: tabPanes(input),
      }),
    ],
  });
