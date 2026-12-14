import { Button, Cluster, Icon, Sticky, Surface, Visible } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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

/** @stability experimental */
export const Header = ({
  html,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; route: AppRouteValue }>): HtmlElement<
  ShellMessageValue,
  "header"
> =>
  Sticky(Surface(html.header, { glass: true, padding: "sm" }), { offset: "none" }).children(
    Cluster(html.div, { gap: "sm", nowrap: true, justify: "between" }).children(
      Cluster(html.div, { gap: "sm", nowrap: true }).children(
        Button(html, {
          variant: "ghost",
          size: "icon",
          onPress: ShellMessage.RequestedToggleSidebar(),
        })
          .attrs({
            "aria-label": messages.text("sidebarToggle"),
            title: messages.text("sidebarToggle"),
          })
          .children(Icon(html, { node: PanelLeft })),
        Breadcrumb({ html, route }),
      ),
      Visible(html.div, { from: "sm" }).children(
        SearchField({
          html,
          action: SEARCH_ACTION,
          label: messages.text("searchAll"),
          value: keywordOf(route),
        }),
      ),
    ),
  );
