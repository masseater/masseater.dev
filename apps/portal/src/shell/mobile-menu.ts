import { Option, Predicate, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Dialog } from "effect/ui/kit";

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
  Dialog(html, {
    props: { open: state.menu },
    onEmit: (event) =>
      pipe(
        Option.liftPredicate(event, Predicate.isTagged("RequestedClose")),
        Option.as(ShellMessage.RequestedCloseMenu()),
        Option.getOrUndefined,
      ),
    view: (dialog) => {
      const popup = dialog
        .popup(
          html.div.class(
            "bg-sidebar text-sidebar-foreground w-sidebar-mobile fixed inset-y-0 start-0 flex h-full flex-col shadow-lg",
          ),
        )
        .children(
          dialog.title(html.h2.class("sr-only")).children(messages.text("menu")),
          Brand(html),
          SheetNav({ html, route: state.route }),
        );
      const viewport = dialog.viewport(html.div.class("fixed inset-0 z-50")).children(popup);
      const backdrop = dialog.backdrop(html.div.class("fixed inset-0 z-50 bg-black/50"));
      const portal = pipe(
        Option.fromNullishOr(dialog.portal(html.div)),
        Option.map((root) => root.children(backdrop, viewport)),
        Option.toArray,
      );
      return html.div.class("contents").children(portal);
    },
  });
