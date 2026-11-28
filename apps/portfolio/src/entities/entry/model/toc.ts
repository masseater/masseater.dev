import { headingsOf } from "@masseater.dev/sloppedia";
import type { Heading } from "@masseater.dev/sloppedia";
import type { MDXModule } from "mdx/types";

export const tocOf = ({ tableOfContents }: Readonly<MDXModule>): readonly Heading[] =>
  headingsOf(tableOfContents);
