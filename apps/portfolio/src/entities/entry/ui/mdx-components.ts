import { markdownComponents } from "@masseater.dev/entry-markdown/ui";
import type { MDXComponents } from "mdx/types";

import { Figure } from "./figure.tsx";
import { Speech } from "./speech.tsx";
import { WikiLink } from "./wiki-link.tsx";
import { YouTube } from "./you-tube.tsx";

export const components: MDXComponents = {
  ...markdownComponents,
  Figure,
  Speech,
  WikiLink,
  YouTube,
};
