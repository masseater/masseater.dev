import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkMdxFrontmatter from "remark-mdx-frontmatter";

import { remarkGitDate } from "./remark-git-date.ts";

export const commonRemarkPlugins = [
  remarkFrontmatter,
  remarkGitDate,
  remarkMdxFrontmatter,
  remarkGfm,
] as const;
