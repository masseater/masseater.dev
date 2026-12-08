import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";

import { remarkGitDate } from "./remark-git-date.ts";

/** @hime5 entry-markdown.remark-plugins.common-remark-plugins */
export const commonRemarkPlugins = [
  remarkFrontmatter,
  remarkGitDate,
  remarkMdxFrontmatter,
  remarkGfm,
] as const;
