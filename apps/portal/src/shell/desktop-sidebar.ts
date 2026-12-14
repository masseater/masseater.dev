import { SidebarPanel, SidebarRail } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

import { Brand } from "./brand.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import type { ShellState } from "./shell-state.ts";
import { SidebarNav } from "./sidebar-nav.ts";
import { ApplySidebarWidth, TrackRail } from "./sidebar-store.ts";
import type { RailRelease } from "./sidebar-store.ts";

const railMessage = ({ moved, width }: RailRelease): ShellMessageValue => {
  if (moved) {
    return ShellMessage.ResizedSidebar({ width });
  }
  return ShellMessage.RequestedToggleSidebar();
};

const Rail = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "button"> =>
  SidebarRail(html)
    .attrs({ "aria-label": messages.text("sidebarRail"), title: messages.text("sidebarRail") })
    .onMount(TrackRail().pipe(Mount.map((release) => railMessage(release))));

/** @stability experimental */
export const DesktopSidebar = ({
  html,
  state,
}: Readonly<{ html: Html.H<ShellMessageValue>; state: ShellState }>): HtmlElement<
  ShellMessageValue,
  "aside"
> =>
  SidebarPanel(html.aside)
    .onMount(ApplySidebarWidth({ width: state.width }))
    .children(Brand(html), SidebarNav({ html, state }), Rail(html));
