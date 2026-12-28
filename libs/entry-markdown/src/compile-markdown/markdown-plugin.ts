import mdx from "@mdx-js/rollup";
import type { Options } from "@mdx-js/rollup";
import type { PluggableList } from "unified";

import { CLOBBER_PREFIX } from "./rehype-footnote-preview.ts";
import { rehypePlugins } from "./rehype-plugins.ts";
import { commonRemarkPlugins } from "./remark-plugins.ts";

/** @hime5 entry-markdown.markdown-plugin.effect-ui-runtime */
const EFFECT_UI_RUNTIME = "@r_masseater/entry-markdown/effect-ui";

/** @hime5 entry-markdown.markdown-plugin.markdown-plugin */
export type MarkdownPlugin = ReturnType<typeof mdx> & Readonly<{ enforce: "pre" }>;

export const effectUiMarkdownOptions = (siteRemarkPlugins: PluggableList): Options => ({
  jsxImportSource: EFFECT_UI_RUNTIME,
  elementAttributeNameCase: "html",
  stylePropertyNameCase: "css",
  development: false,
  remarkPlugins: [...commonRemarkPlugins, ...siteRemarkPlugins],
  rehypePlugins,
  remarkRehypeOptions: {
    footnoteLabel: "出典",
    footnoteLabelProperties: {},
    footnoteBackLabel: "本文に戻る",
    clobberPrefix: CLOBBER_PREFIX,
  },
});

export const effectUiMarkdownPlugin = (siteRemarkPlugins: PluggableList): MarkdownPlugin => ({
  enforce: "pre",
  ...mdx(effectUiMarkdownOptions(siteRemarkPlugins)),
});
