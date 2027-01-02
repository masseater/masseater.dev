import {
  Icon,
  Link,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarItem,
  SidebarLabel,
  Stack,
  Tooltip,
  hrefOf,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { SITE_NAME } from "#/config/index.ts";
import { AppRoute, NAV_GROUPS, TOP_GROUP, isActive } from "#/routes/index.ts";
import type { AppRouteValue, NavGroup, NavItem } from "#/routes/index.ts";
import { currentOf } from "#/ui/index.ts";

import { ShellMessage } from "./shell-message.ts";
import type { ShellMessageValue } from "./shell-message.ts";
import type { Sidebar } from "./shell-state.ts";

/** @hime5 portal.sidebar-nav.tip-gap */
const TIP_GAP = 4;

/** @hime5 portal.sidebar-nav.no-delay */
const NO_DELAY = 0;

/**
 * @hime5 portal.shell.sidebar-nav.nav-state
 * @stability experimental
 */
export type NavState = Readonly<{
  route: AppRouteValue;
  sidebar: Sidebar;
}>;

const tipOpen = (sidebar: Sidebar, label: string): boolean =>
  sidebar.status === "collapsed" && Option.contains(sidebar.tip, label);

const NavLink = ({
  html,
  item,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; item: NavItem; route: AppRouteValue }>): ReturnType<
  Html.H<ShellMessageValue>["a"]["attr"]
> => {
  const current = Option.getOrUndefined(currentOf(isActive(route, item)));
  return SidebarItem(Link(html, { href: hrefOf(AppRoute, item.route) }))
    .attr("aria-current", current)
    .children(Icon(html, { node: item.icon }), SidebarLabel(html.span).children(item.label()));
};

const TippedLink = ({
  html,
  item,
  state,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  item: NavItem;
  state: NavState;
}>): View.Content<ShellMessageValue> =>
  Tooltip(html, {
    key: item.key,
    props: {
      open: tipOpen(state.sidebar, item.key),
      disabled: state.sidebar.status === "expanded",
      side: "right",
      sideOffset: TIP_GAP,
      delay: NO_DELAY,
    },
    onEmit: {
      RequestedOpen: () => ShellMessage.RequestedOpenTip({ label: item.key }),
      RequestedClose: () => ShellMessage.RequestedCloseTip({ label: item.key }),
    },
    view: (tooltip) => {
      const popup = tooltip.popup(html.div).children(item.label());
      return html.div.children(
        tooltip.trigger(NavLink({ html, item, route: state.route })),
        tooltip.positioner(html.div).children(popup),
      );
    },
  });

const Group = ({
  html,
  group,
  link,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  group: NavGroup;
  link: (item: NavItem) => View.Content<ShellMessageValue>;
}>): ReturnType<Html.H<ShellMessageValue>["div"]["attr"]> => {
  const items = pipe(
    group.items,
    Arr.map((item) => html.li.key(item.key).children(link(item))),
  );
  return Stack(html.div.key(group.key), { gap: "none" }).children(
    SidebarGroupLabel(html.div).children(group.label()),
    SidebarGroup(html.ul).attr("aria-label", group.label()).children(items),
  );
};

/** @hime5 portal.sidebar-nav.groups */
const GROUPS: readonly NavGroup[] = [TOP_GROUP, ...NAV_GROUPS];

const navOf = ({
  html,
  link,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  link: (item: NavItem) => View.Content<ShellMessageValue>;
}>): ReturnType<Html.H<ShellMessageValue>["nav"]["attr"]> =>
  html.nav.attr("aria-label", SITE_NAME).children(
    pipe(
      GROUPS,
      Arr.map((group) => Group({ html, group, link })),
    ),
  );

/** @stability experimental */
export const SidebarNav = ({
  html,
  state,
}: Readonly<{ html: Html.H<ShellMessageValue>; state: NavState }>): ReturnType<
  Html.H<ShellMessageValue>["nav"]["attr"]
> => navOf({ html, link: (item) => TippedLink({ html, item, state }) });

/** @stability experimental */
export const SheetNav = ({
  html,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; route: AppRouteValue }>): ReturnType<
  Html.H<ShellMessageValue>["nav"]["attr"]
> => navOf({ html, link: (item) => NavLink({ html, item, route }) });
