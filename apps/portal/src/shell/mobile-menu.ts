import { Drawer, Heading } from "@masseater.dev/plover/ui";
import { Option, Predicate, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";

import { Brand } from "./brand.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import type { ShellState } from "./shell-state.ts";
import { SheetNav } from "./sidebar-nav.ts";

/** @stability experimental */
export const MobileMenu = ({
  html,
  state,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  state: ShellState;
}>): View.Content<ShellMessageValue> =>
  Drawer(html, {
    props: { open: state.menu },
    onEmit: (event) =>
      pipe(
        Option.liftPredicate(event, Predicate.isTagged("RequestedClose")),
        Option.as(ShellMessage.RequestedCloseMenu()),
        Option.getOrUndefined,
      ),
    view: (drawer) => {
      const popup = drawer
        .popup(html.div)
        .children(
          drawer.title(Heading(html, { level: 2, hidden: true })).children(messages.text("menu")),
          Brand(html),
          SheetNav({ html, route: state.route }),
        );
      const viewport = drawer.viewport(html.div).children(popup);
      const portal = drawer.portal(html.div);
      return html.div.children(
        pipe(
          Option.fromNullishOr(portal),
          Option.map((root) => root.children(drawer.backdrop(html.div), viewport)),
          Option.toArray,
        ),
      );
    },
  });
