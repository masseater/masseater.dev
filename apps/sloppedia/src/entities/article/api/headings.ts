import { headingsOf } from "@masseater.dev/sloppedia";
import type { Heading } from "@masseater.dev/sloppedia";
import { Array as Arr, Option } from "effect";
import type { MDXModule } from "mdx/types";

import { findLoadedBody } from "./body.ts";

export const loadedHeadings = (slug: string): readonly Heading[] =>
  Option.match(findLoadedBody(slug), {
    onNone: Arr.empty,
    onSome: ({ tableOfContents }: Readonly<MDXModule>) => headingsOf(tableOfContents),
  });
