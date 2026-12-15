import { Page, SidebarFrame, SidebarInset, SkipLink } from "@masseater.dev/plover/ui";
import { Mount } from "effect/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

import { DesktopSidebar } from "./desktop-sidebar.ts";
import { Header } from "./header.ts";
import { MobileMenu } from "./mobile-menu.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import { isOpen } from "./shell-state.ts";
import type { ShellState } from "./shell-state.ts";
import { ReadSidebar } from "./sidebar-store.ts";

/** @hime5 portal.shell.restored */
const restored = ReadSidebar().pipe(
  Mount.map(({ open, width }) => ShellMessage.RestoredSidebar({ open, width })),
);

/** @stability experimental */
export const Shell = ({
  html,
  state,
  page,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  state: ShellState;
  page: View.Outlet;
}>): Html.Element<ShellMessageValue, never, Html.EventsOf<"div">, HTMLDivElement, "div"> => {
  const main = Page(html.main, { width: "full", gap: "lg", padding: "lg" })
    .attr("id", "content")
    .children(page);
  return SidebarFrame(html.div, { collapsed: !isOpen(state.sidebar) })
    .onMount(restored)
    .children(
      SkipLink(html, { target: "content" }).children(messages.text("skipToContent")),
      DesktopSidebar({ html, state }),
      MobileMenu({ html, state }),
      SidebarInset(html.div).children(Header({ html, route: state.route }), main),
    );
};
