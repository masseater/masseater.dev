import type { MDXComponents } from "mdx/types";

import { FootnoteRef } from "./footnote-ref.tsx";
import { LazyImage } from "./lazy-image.tsx";
import { ScrollTable } from "./scroll-table.tsx";

export const markdownComponents: MDXComponents = {
  FootnoteRef,
  img: LazyImage,
  table: ScrollTable,
};
