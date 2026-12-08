import type { MarkdownModule } from "@masseater.dev/entry-markdown/effect-ui";
import { headingsOf } from "@masseater.dev/sloppedia";
import type { Heading } from "@masseater.dev/sloppedia";

/** @stability experimental */
export const tocOf = ({ tableOfContents }: MarkdownModule): readonly Heading[] =>
  headingsOf(tableOfContents);
