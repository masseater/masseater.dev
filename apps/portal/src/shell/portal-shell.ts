import { Option, Schema, pipe } from "effect";
import { Router } from "effect/ui";
import { Html, HtmlSubscription } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";

import { ShellMessage } from "./shell-message.ts";
import { SidebarSchema, isOpen, sidebarOf } from "./shell-state.ts";
import type { Sidebar } from "./shell-state.ts";
import { Shell } from "./shell.ts";
import { SaveSidebar } from "./sidebar-store.ts";
import { DEFAULT_SIDEBAR_WIDTH } from "./sidebar-width.ts";

/** @hime5 portal.portal-shell.desktop */
const DESKTOP = "(min-width: 48rem)";

/** @hime5 portal.shell.portal-shell.shell-model */
const ShellModel = Schema.Struct({
  route: AppRoute,
  sidebar: SidebarSchema,
  width: Schema.Finite,
  desktop: Schema.Boolean,
  menu: Schema.Boolean,
});

const withTip =
  (tip: (current: Option.Option<string>) => Option.Option<string>) =>
  (sidebar: Sidebar): Sidebar => {
    if (sidebar.status === "expanded") {
      return sidebar;
    }
    return { status: "collapsed", tip: tip(sidebar.tip) };
  };

const closedTip =
  (label: string) =>
  (tip: Option.Option<string>): Option.Option<string> =>
    pipe(
      tip,
      Option.filter((open) => open !== label),
    );

/** @stability experimental */
export const PortalShell = Html.component({
  name: "PortalShell",
  props: Schema.Struct({ route: AppRoute }),
  model: ShellModel,
  message: ShellMessage,
  slots: ["page"],
}).make({
  init: (step) => ({
    route: step.props.route,
    sidebar: sidebarOf(true),
    width: DEFAULT_SIDEBAR_WIDTH,
    desktop: true,
    menu: false,
  }),
  update: {
    ChangedRoute: (step, { route }) =>
      step.evolve({ route, menu: false, sidebar: withTip(() => Option.none()) }),
    ChangedDesktop: (step, { desktop }) => step.evolve({ desktop }),
    RestoredSidebar: (step, { open, width }) => step.evolve({ sidebar: sidebarOf(open), width }),
    RequestedToggleSidebar: (step) => {
      if (!step.model.desktop) {
        return step.evolve({ menu: true });
      }
      const open = !isOpen(step.model.sidebar);
      return step
        .evolve({ sidebar: sidebarOf(open) })
        .run(SaveSidebar.make({ open, width: step.model.width }));
    },
    ResizedSidebar: (step, { width }) => {
      if (!isOpen(step.model.sidebar)) {
        return step.model;
      }
      return step.evolve({ width }).run(SaveSidebar.make({ open: true, width }));
    },
    RequestedCloseMenu: (step) => step.evolve({ menu: false }),
    RequestedOpenTip: (step, { label }) =>
      step.evolve({ sidebar: withTip(() => Option.some(label)) }),
    RequestedCloseTip: (step, { label }) => step.evolve({ sidebar: withTip(closedTip(label)) }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => ShellMessage.ChangedRoute({ route })),
    HtmlSubscription.onMediaQuery(DESKTOP, (desktop) => ShellMessage.ChangedDesktop({ desktop })),
    HtmlSubscription.shortcuts([
      { key: "b", mod: true, message: ShellMessage.RequestedToggleSidebar(), whileTyping: true },
    ]),
  ],
  view: (html, model) => Shell({ html, state: model, page: html.slots.page }),
});
