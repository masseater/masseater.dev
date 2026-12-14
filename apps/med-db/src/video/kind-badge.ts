import { Badge, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { Accent } from "#/theme.ts";
import { kindLabel } from "#/video/video-kind.ts";
import type { VideoKind } from "#/video/video-kind.ts";

const KIND_TONE = {
  medley: Accent.pink,
  collab: Accent.cyan,
  single: Accent.green,
  other: Tone.secondary,
} as const satisfies Readonly<Record<VideoKind, string>>;

/** @stability experimental */
export const KindBadge = <Msg>(html: Html.H<Msg>, kind: VideoKind): HtmlElement<Msg, "span"> =>
  Badge(html.span, { tone: KIND_TONE[kind] }).children(kindLabel(kind));
