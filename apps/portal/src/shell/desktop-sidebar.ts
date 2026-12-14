import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

import { Brand } from "./brand.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import { isOpen } from "./shell-state.ts";
import type { ShellState } from "./shell-state.ts";
import { SidebarNav } from "./sidebar-nav.ts";
import { ApplySidebarWidth, TrackRail } from "./sidebar-store.ts";
import type { RailRelease } from "./sidebar-store.ts";

/** @hime5 portal.desktop-sidebar.skip-tab */
const SKIP_TAB = "-1";

const stateOf = (open: boolean): "expanded" | "collapsed" => {
  if (open) {
    return "expanded";
  }
  return "collapsed";
};

const collapsibleOf = (open: boolean): "" | "icon" => {
  if (open) {
    return "";
  }
  return "icon";
};

const railMessage = ({ moved, width }: RailRelease): ShellMessageValue => {
  if (moved) {
    return ShellMessage.ResizedSidebar({ width });
  }
  return ShellMessage.RequestedToggleSidebar();
};

const Rail = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "button"> =>
  html.button
    .class(
      "hover:after:bg-sidebar-border absolute inset-y-0 -end-4 z-20 hidden w-4 -translate-x-1/2 cursor-col-resize touch-pan-y transition-all ease-linear group-data-[state=collapsed]:cursor-e-resize after:absolute after:inset-y-0 after:start-1/2 after:w-0.5 sm:flex",
    )
    .attrs({
      type: "button",
      "aria-label": messages.text("sidebarRail"),
      title: messages.text("sidebarRail"),
      tabindex: SKIP_TAB,
    })
    .onMount(TrackRail().pipe(Mount.map((release) => railMessage(release))));

const Panel = ({
  html,
  state,
}: Readonly<{ html: Html.H<ShellMessageValue>; state: ShellState }>): HtmlElement<
  ShellMessageValue,
  "div"
> => {
  const body = html.aside
    .class("bg-sidebar flex h-full w-full flex-col")
    .children(Brand(html), SidebarNav({ html, state }));
  return html.div
    .class(
      "w-sidebar group-data-[collapsible=icon]:w-sidebar-icon border-sidebar-border fixed inset-y-0 start-0 z-10 hidden h-svh border-e motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-linear md:flex",
    )
    .onMount(ApplySidebarWidth({ width: state.width }))
    .children(body, Rail(html));
};

/** @stability experimental */
export const DesktopSidebar = ({
  html,
  state,
}: Readonly<{ html: Html.H<ShellMessageValue>; state: ShellState }>): HtmlElement<
  ShellMessageValue,
  "div"
> =>
  html.div
    .class("group peer text-sidebar-foreground hidden md:block")
    .attrs({
      "data-state": stateOf(isOpen(state.sidebar)),
      "data-collapsible": collapsibleOf(isOpen(state.sidebar)),
    })
    .children(
      html.div.class(
        "w-sidebar group-data-[collapsible=icon]:w-sidebar-icon relative bg-transparent motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-linear",
      ),
      Panel({ html, state }),
    );
