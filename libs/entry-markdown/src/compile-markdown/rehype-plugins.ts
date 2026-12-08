import rehypeShiki from "@shikijs/rehype";
import rehypeExtractToc from "@stefanprobst/rehype-extract-toc";
import rehypeExportToc from "@stefanprobst/rehype-extract-toc/mdx";
import rehypeSlug from "rehype-slug";
import type { PluggableList } from "unified";

import { rehypeFootnotePreview } from "./rehype-footnote-preview.ts";
import { rehypeTableLabel } from "./rehype-table-label.ts";

/** @hime5 entry-markdown.rehype-plugins.rehype-plugins */
export const rehypePlugins: PluggableList = [
  rehypeSlug,
  rehypeTableLabel,
  rehypeExtractToc,
  rehypeExportToc,
  [rehypeShiki, { theme: "github-light" }],
  rehypeFootnotePreview,
];
