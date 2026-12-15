import type { Component } from "@masseater.dev/entry-markdown/effect-ui";
import type { ImagePriority } from "@masseater.dev/plover/ui";

import { YouTubeLink } from "#/ui/index.ts";

/**
 * @hime5 portfolio.entry.you-tube.you-tube-props
 * @stability experimental
 */
export type YouTubeProps = Readonly<{ id: string; title: string; priority?: ImagePriority }>;

/** @stability experimental */
export const YouTube: Component<YouTubeProps> =
  ({ id, title, priority }) =>
  (html) => [YouTubeLink({ html, id, title, priority: priority ?? "lazy" })];
