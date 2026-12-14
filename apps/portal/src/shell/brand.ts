import { verbatim } from "@masseater.dev/plover";
import { Icon, Link, SidebarItem, SidebarLabel, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";
import { LayoutDashboard } from "lucide";

import { SITE_NAME } from "#/config/index.ts";
import { AppRoute, HOME } from "#/routes/index.ts";

import type { ShellMessageValue } from "./shell-message.ts";

/** @hime5 portal.brand.owner */
const OWNER = "masseater";

/** @stability experimental */
export const Brand = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "a"> =>
  SidebarItem(Link(html, { href: AppRoute.print(HOME.route) })).children(
    Icon(html, { node: LayoutDashboard }),
    SidebarLabel(html.span).children(
      Stack(html.span, { gap: "none" }).children(
        Text(html.span, { bold: true, truncate: true }).children(verbatim(OWNER)),
        Text(html.span, { size: "xs", quiet: true, truncate: true }).children(verbatim(SITE_NAME)),
      ),
    ),
  );
