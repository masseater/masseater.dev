import { Button, Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";
import { PanelLeft } from "lucide";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import type { AppRouteValue } from "#/routes/index.ts";
import { SearchField } from "#/ui/index.ts";

import { Breadcrumb } from "./breadcrumb.ts";
import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";

/** @hime5 portal.header.search-action */
const SEARCH_ACTION = AppRoute.print(AppRoute.Search({ search: {} }));

const keywordOf = (route: AppRouteValue): string => {
  if (AppRoute.guards.Search(route)) {
    return route.search.keyword ?? "";
  }
  return "";
};

const HeaderSearch = ({
  html,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; route: AppRouteValue }>): HtmlElement<
  ShellMessageValue,
  "div"
> =>
  html.div.class("ms-auto hidden w-full max-w-sm sm:block").children(
    SearchField({
      html,
      action: SEARCH_ACTION,
      label: messages.text("searchAll"),
      value: keywordOf(route),
    }),
  );

/** @stability experimental */
export const Header = ({
  html,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; route: AppRouteValue }>): HtmlElement<
  ShellMessageValue,
  "header"
> =>
  html.header
    .class(
      "bg-background/95 sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b px-4 backdrop-blur",
    )
    .children(
      Button({
        html,
        variant: "ghost",
        size: "icon-sm",
        onPress: ShellMessage.RequestedToggleSidebar(),
      })
        .attrs({
          "aria-label": messages.text("sidebarToggle"),
          title: messages.text("sidebarToggle"),
        })
        .children(Icon({ html, node: PanelLeft })),
      html.div
        .class("flex min-w-0 flex-1 items-center gap-4")
        .children(Breadcrumb({ html, route }), HeaderSearch({ html, route })),
    );
