import { Icon, RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";
import { LayoutDashboard } from "lucide";

import { SITE_NAME } from "#/shared/config/index.ts";
import { AppRoute, HOME } from "#/shared/routes/index.ts";

import type { ShellMessageValue } from "./shell-message.ts";

/** @hime5 portal.brand.owner */
const OWNER = "masseater";

const BrandMark = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "span"> =>
  html.span
    .class(
      "bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg",
    )
    .children(Icon({ html, node: LayoutDashboard }).class("size-4"));

const BrandName = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "span"> =>
  html.span
    .class("grid flex-1 text-left leading-tight")
    .children(
      html.span.class("truncate font-bold").children(OWNER),
      html.span.class("text-muted-foreground truncate text-xs").children(SITE_NAME),
    );

/** @stability experimental */
export const Brand = (html: Html.H<ShellMessageValue>): HtmlElement<ShellMessageValue, "div"> =>
  html.div
    .class("flex flex-col gap-2 p-2")
    .children(
      RouteLink({ html, routes: AppRoute, route: HOME.route })
        .class(
          "ring-sidebar-ring hover:bg-sidebar-accent flex h-12 w-full items-center gap-2 overflow-hidden rounded-md p-2 text-left text-sm outline-hidden transition-all group-data-[collapsible=icon]:size-8! group-data-[collapsible=icon]:p-0! focus-visible:ring-2",
        )
        .children(BrandMark(html), BrandName(html)),
    );
