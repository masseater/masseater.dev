import type { Component } from "@masseater.dev/entry-markdown/effect-ui";

import { YouTubeLink } from "#/shared/ui/index.ts";

/** @stability experimental */
export type YouTubeProps = Readonly<{ id: string; title: string }>;

/** @stability experimental */
export const YouTube: Component<YouTubeProps> =
  ({ id, title }) =>
  (html) => [html.div.class("my-6").children(YouTubeLink({ html, id, title }))];
