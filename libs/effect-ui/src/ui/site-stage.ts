import { BACKDROP_STYLE_HASH } from "@r_masseater/react-ui/backdrop-palette";
import type { PageSources } from "@r_masseater/workers-otel/security-headers";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";
import { FollowViewportPointer } from "#/pointer-mounts.ts";

import { Backdrop } from "./backdrop.ts";
import { PortfolioHeader } from "./portfolio-header.ts";

/** @hime5 effect-ui.site-stage.pointer-follower */
const POINTER_FOLLOWER = FollowViewportPointer();

/**
 * @hime5 effect-ui.site-stage.stage-sources
 * @stability experimental
 */
export const STAGE_SOURCES = { style: [BACKDROP_STYLE_HASH] } as const satisfies PageSources;

const stageOf = <Msg>(
  html: Html.H<Msg>,
  ...children: readonly View.Children<Msg, never>[]
): HtmlElement<Msg, "div"> =>
  html.div
    .class("stage relative isolate flex min-h-dvh flex-col")
    .onMount(POINTER_FOLLOWER)
    .children(
      html.div
        .class("stage fixed inset-0 -z-10")
        .attr("data-stage-layer", "")
        .children(Backdrop(html)),
      ...children,
    );

/** @stability experimental */
export const Stage = <Msg>({
  html,
  children,
}: Readonly<{ html: Html.H<Msg>; children: View.Children<Msg, never> }>): HtmlElement<Msg, "div"> =>
  stageOf(html, children);

/** @stability experimental */
export const SiteStage = <Msg>({
  html,
  children,
}: Readonly<{ html: Html.H<Msg>; children: View.Children<Msg, never> }>): HtmlElement<Msg, "div"> =>
  stageOf(html, [PortfolioHeader(html)], children);
