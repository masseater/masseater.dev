import mdx from "@mdx-js/rollup";
import type { PluggableList } from "unified";

import { rehypePlugins } from "./rehype-plugins.ts";
import { commonRemarkPlugins } from "./remark-plugins.ts";

export const markdownPlugin = (siteRemarkPlugins: PluggableList) =>
  ({
    enforce: "pre",
    ...mdx({
      remarkPlugins: [...commonRemarkPlugins, ...siteRemarkPlugins],
      rehypePlugins,
      remarkRehypeOptions: {
        footnoteLabel: "出典",
        footnoteLabelProperties: {},
        footnoteBackLabel: "本文に戻る",
      },
    }),
  }) as const;
