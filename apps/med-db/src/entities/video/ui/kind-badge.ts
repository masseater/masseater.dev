import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { VIDEO_KIND_LABEL } from "#/entities/video/lib/video-kind.ts";
import type { VideoKind } from "#/entities/video/lib/video-kind.ts";
import { Badge } from "#/shared/ui/badge.ts";

const KIND_VARIANT = {
  medley: "pink",
  collab: "cyan",
  single: "green",
  other: "secondary",
} as const satisfies Readonly<Record<VideoKind, string>>;

/** @stability experimental */
export const KindBadge = <Msg>(html: Html.H<Msg>, kind: VideoKind): HtmlElement<Msg, "span"> =>
  Badge(html, KIND_VARIANT[kind]).children(VIDEO_KIND_LABEL[kind]);
