import { markdownViews } from "@r_masseater/entry-markdown/effect-ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { MarkdownModule } from "./markdown.ts";
import { WikiLink } from "./wiki-link.ts";

/** @hime5 sloppedia.article-body.components */
const components = { ...markdownViews(), WikiLink };

/** @stability experimental */
export const articleBody = <Msg>({
  html,
  body,
}: Readonly<{ html: Html.H<Msg>; body: MarkdownModule }>): View.Children<Msg, never> =>
  body.default({ components })(html);
