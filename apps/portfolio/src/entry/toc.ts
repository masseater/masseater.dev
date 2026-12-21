import type { MarkdownModule } from "@r_masseater/entry-markdown/effect-ui";
import { headingsOf } from "@r_masseater/sloppedia";
import type { Heading } from "@r_masseater/sloppedia";

/** @stability experimental */
export const tocOf = ({ tableOfContents }: MarkdownModule): readonly Heading[] =>
  headingsOf(tableOfContents);
