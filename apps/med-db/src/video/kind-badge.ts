import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { BADGE_VARIANT, Badge } from "#/ui/index.ts";
import { VIDEO_KIND_LABEL } from "#/video/video-kind.ts";
import type { VideoKind } from "#/video/video-kind.ts";

const KIND_VARIANT = {
  medley: BADGE_VARIANT.pink,
  collab: BADGE_VARIANT.cyan,
  single: BADGE_VARIANT.green,
  other: BADGE_VARIANT.secondary,
} as const satisfies Readonly<Record<VideoKind, string>>;

/** @stability experimental */
export const KindBadge = <Msg>(html: Html.H<Msg>, kind: VideoKind): HtmlElement<Msg, "span"> =>
  Badge(html, KIND_VARIANT[kind]).children(VIDEO_KIND_LABEL[kind]);
