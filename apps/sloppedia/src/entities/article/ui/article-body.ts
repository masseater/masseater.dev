import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { markdownViews } from "@masseater.dev/entry-markdown/effect-ui";
import type { MarkdownModule } from "@masseater.dev/entry-markdown/effect-ui";

import { WikiLink } from "./wiki-link.ts";

const components = { ...markdownViews, WikiLink };

/** @stability experimental */
export const articleBody = <Msg>({
  html,
  body,
}: Readonly<{ html: Html.H<Msg>; body: MarkdownModule }>): View.Children<Msg, never> =>
  body.default({ components })(html);
