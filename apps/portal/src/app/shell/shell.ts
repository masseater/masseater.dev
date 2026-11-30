import { Mount } from "@effect/ui";
import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";

import { DesktopSidebar } from "./desktop-sidebar.ts";
import { Header } from "./header.ts";
import { MobileMenu } from "./mobile-menu.ts";
import type { PageNeeds } from "./mount-page.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import type { ShellState } from "./shell-state.ts";
import { ReadSidebar } from "./sidebar-store.ts";

const SKIP = "本文へ移動";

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
  page: View.Content<ShellMessageValue, PageNeeds>;
}>): Html.Element<ShellMessageValue, PageNeeds, Html.EventsOf<"div">, HTMLDivElement, "div"> => {
  const main = html.main
    .class("flex w-full max-w-screen-2xl flex-1 flex-col gap-5 p-4 sm:p-6")
    .attr("id", "content")
    .children(page);
  return html.div
    .class("group/sidebar-wrapper flex min-h-svh w-full")
    .onMount(restored)
    .children(
      html.a
        .class(
          "bg-background focus:ring-ring sr-only z-50 rounded-md px-3 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:ring-2",
        )
        .attr("href", "#content")
        .children(SKIP),
      DesktopSidebar({ html, state }),
      MobileMenu({ html, state }),
      html.div
        .class("bg-background relative flex w-full min-w-0 flex-1 flex-col")
        .children(Header({ html, route: state.route }), main),
    );
};
