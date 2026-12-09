import { Icon, RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";
import { Tooltip } from "effect/ui/kit";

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

/** @hime5 portal.sidebar-nav.link-class */
const LINK_CLASS =
  "ring-sidebar-ring hover:bg-sidebar-accent hover:text-sidebar-accent-foreground aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-sidebar-accent-foreground flex h-9 w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-hidden transition-all group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-2! focus-visible:ring-2 aria-[current=page]:font-bold";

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
}: Readonly<{ html: Html.H<ShellMessageValue>; item: NavItem; route: AppRouteValue }>): HtmlElement<
  ShellMessageValue,
  "a"
> =>
  RouteLink({ html, routes: AppRoute, route: item.route })
    .class(LINK_CLASS)
    .attr("aria-current", currentOf(isActive(route, item)))
    .children(
      Icon({ html, node: item.icon }).class("size-4 shrink-0"),
      html.span.class("truncate").children(item.label),
    );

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
    key: item.label,
    props: {
      open: tipOpen(state.sidebar, item.label),
      disabled: state.sidebar.status === "expanded",
      side: "right",
      sideOffset: TIP_GAP,
      delay: NO_DELAY,
    },
    onEmit: {
      RequestedOpen: () => ShellMessage.RequestedOpenTip({ label: item.label }),
      RequestedClose: () => ShellMessage.RequestedCloseTip({ label: item.label }),
    },
    view: (tooltip) => {
      const popup = tooltip
        .popup(html.div.class("bg-foreground text-background rounded-md px-3 py-1.5 text-xs"))
        .children(item.label);
      return html.div.children(
        tooltip.trigger(NavLink({ html, item, route: state.route })),
        tooltip.positioner(html.div.class("z-50")).children(popup),
      );
    },
  });

const itemsOf = ({
  html,
  items,
  link,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  items: readonly NavItem[];
  link: (item: NavItem) => View.Content<ShellMessageValue>;
}>): readonly HtmlElement<ShellMessageValue, "li">[] =>
  pipe(
    items,
    Arr.map((item) => html.li.key(item.label).class("relative").children(link(item))),
  );

const Group = ({
  html,
  group,
  link,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  group: NavGroup;
  link: (item: NavItem) => View.Content<ShellMessageValue>;
}>): HtmlElement<ShellMessageValue, "div"> =>
  html.div
    .key(group.label)
    .class("relative flex w-full min-w-0 flex-col p-2")
    .children(
      html.div
        .class(
          "text-sidebar-foreground/70 flex h-8 shrink-0 items-center rounded-md px-2 text-xs font-medium group-data-[collapsible=icon]:-mt-8 group-data-[collapsible=icon]:opacity-0 motion-safe:transition-all motion-safe:duration-200 motion-safe:ease-linear",
        )
        .children(group.label),
      html.ul
        .class("flex w-full min-w-0 flex-col gap-1")
        .attr("aria-label", group.label)
        .children(itemsOf({ html, items: group.items, link })),
    );

/** @hime5 portal.sidebar-nav.groups */
const GROUPS: readonly NavGroup[] = [TOP_GROUP, ...NAV_GROUPS];

const groupsOf = ({
  html,
  link,
}: Readonly<{
  html: Html.H<ShellMessageValue>;
  link: (item: NavItem) => View.Content<ShellMessageValue>;
}>): readonly HtmlElement<ShellMessageValue, "div">[] =>
  pipe(
    GROUPS,
    Arr.map((group) => Group({ html, group, link })),
  );

/** @stability experimental */
export const SidebarNav = ({
  html,
  state,
}: Readonly<{ html: Html.H<ShellMessageValue>; state: NavState }>): HtmlElement<
  ShellMessageValue,
  "nav"
> =>
  html.nav
    .class("flex min-h-0 flex-1 flex-col overflow-auto")
    .attr("aria-label", SITE_NAME)
    .children(groupsOf({ html, link: (item) => TippedLink({ html, item, state }) }));

/** @stability experimental */
export const SheetNav = ({
  html,
  route,
}: Readonly<{ html: Html.H<ShellMessageValue>; route: AppRouteValue }>): HtmlElement<
  ShellMessageValue,
  "nav"
> =>
  html.nav
    .class("flex min-h-0 flex-1 flex-col overflow-auto")
    .attr("aria-label", SITE_NAME)
    .children(groupsOf({ html, link: (item) => NavLink({ html, item, route }) }));
