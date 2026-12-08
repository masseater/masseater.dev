import { markdownViews } from "@masseater.dev/entry-markdown/effect-ui";
import type { MarkdownModule } from "@masseater.dev/entry-markdown/effect-ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { Figure } from "./figure-view.ts";
import { Speech } from "./speech.ts";
import { YouTube } from "./you-tube.ts";

/** @hime5 portfolio.entry-body.components */
const components = { ...markdownViews, Figure, Speech, YouTube };

/** @stability experimental */
export const entryBody = <Msg>({
  html,
  body,
}: Readonly<{ html: Html.H<Msg>; body: MarkdownModule }>): View.Children<Msg, never> =>
  body.default({ components })(html);
