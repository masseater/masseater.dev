import { Router } from "@effect/ui";
import { Html, HtmlSubscription } from "@effect/ui/html";
import { Option, Schema, pipe } from "effect";

import { DEFAULT_SIDEBAR_WIDTH } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { headOf } from "./head.ts";
import { pageOf } from "./shell/page-of.ts";
import { ShellMessage } from "./shell/shell-message.ts";
import { Shell } from "./shell/shell.ts";
import { SaveSidebar } from "./shell/sidebar-store.ts";

const DESKTOP = "(min-width: 48rem)";

const ShellModel = Schema.Struct({
  route: AppRoute,
  open: Schema.Boolean,
  width: Schema.Finite,
  desktop: Schema.Boolean,
  menu: Schema.Boolean,
  tip: Schema.Option(Schema.String),
});

const closedTip = (tip: Option.Option<string>, label: string): Option.Option<string> =>
  pipe(
    tip,
    Option.filter((open) => open !== label),
  );

/** @stability experimental */
export const App = Html.component({
  name: "App",
  props: Schema.Struct({ route: AppRoute }),
  model: ShellModel,
  message: ShellMessage,
}).make({
  init: (step) => ({
    route: step.props.route,
    open: true,
    width: DEFAULT_SIDEBAR_WIDTH,
    desktop: true,
    menu: false,
    tip: Option.none(),
  }),
  update: {
    ChangedRoute: (step, { route }) => step.evolve({ route, menu: false, tip: Option.none() }),
    ChangedDesktop: (step, { desktop }) => step.evolve({ desktop }),
    RestoredSidebar: (step, { open, width }) => step.evolve({ open, width }),
    RequestedToggleSidebar: (step) => {
      if (!step.model.desktop) {
        return step.evolve({ menu: true });
      }
      const open = !step.model.open;
      return step.evolve({ open }).run(SaveSidebar.make({ open, width: step.model.width }));
    },
    ResizedSidebar: (step, { width }) => {
      if (!step.model.open) {
        return step.model;
      }
      return step.evolve({ width }).run(SaveSidebar.make({ open: true, width }));
    },
    RequestedCloseMenu: (step) => step.evolve({ menu: false }),
    RequestedOpenTip: (step, { label }) => step.evolve({ tip: Option.some(label) }),
    RequestedCloseTip: (step, { label }) => step.evolve({ tip: (tip) => closedTip(tip, label) }),
  },
  subscriptions: ({ model }) => [
    Router.subscription(AppRoute, model.route, (route) => ShellMessage.ChangedRoute({ route })),
    HtmlSubscription.onMediaQuery(DESKTOP, (desktop) => ShellMessage.ChangedDesktop({ desktop })),
    HtmlSubscription.shortcuts([
      { key: "b", mod: true, message: ShellMessage.RequestedToggleSidebar(), whileTyping: true },
    ]),
  ],
  head: ({ model }) => headOf(model.route),
  view: (html, model) => Shell({ html, state: model, page: pageOf(html, model.route) }),
});
