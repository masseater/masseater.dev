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
> => {
  const toggleLabel = messages.text("sidebarToggle");
  const toggle = Button(html, {
    variant: "ghost",
    size: "icon",
    onPress: ShellMessage.RequestedToggleSidebar(),
  })
    .attrs({ "aria-label": toggleLabel, title: toggleLabel })
    .children(Icon(html, { node: PanelLeft }));
  const search = SearchField({
    html,
    action: SEARCH_ACTION,
    label: messages.text("searchAll"),
    value: keywordOf(route),
  });
  const leading = Cluster(html.div, { gap: "sm", nowrap: true }).children(
    toggle,
    Breadcrumb({ html, route }),
  );
  const bar = Cluster(html.div, { gap: "sm", nowrap: true, justify: "between" }).children(
    leading,
    Visible(html.div, { from: "sm" }).children(search),
  );
  const surface = Surface(html.header, { glass: true, padding: "sm" });
  return Sticky(surface, { offset: "none" }).children(bar);
};
