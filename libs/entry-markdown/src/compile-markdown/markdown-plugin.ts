import mdx from "@mdx-js/rollup";
import type { Options } from "@mdx-js/rollup";
import type { PluggableList } from "unified";

import { CLOBBER_PREFIX } from "./rehype-footnote-preview.ts";
import { rehypePlugins } from "./rehype-plugins.ts";
import { commonRemarkPlugins } from "./remark-plugins.ts";

/** @hime5 entry-markdown.markdown-plugin.effect-ui-runtime */
const EFFECT_UI_RUNTIME = "@masseater.dev/entry-markdown/effect-ui";

/** @hime5 entry-markdown.markdown-plugin.markdown-plugin */
export type MarkdownPlugin = ReturnType<typeof mdx> & Readonly<{ enforce: "pre" }>;

const optionsOf = (siteRemarkPlugins: PluggableList, runtime: Options): Options => ({
  ...runtime,
  remarkPlugins: [...commonRemarkPlugins, ...siteRemarkPlugins],
  rehypePlugins,
  remarkRehypeOptions: {
    footnoteLabel: "出典",
    footnoteLabelProperties: {},
    footnoteBackLabel: "本文に戻る",
    clobberPrefix: CLOBBER_PREFIX,
  },
});

const pluginOf = (options: Options): MarkdownPlugin => ({ enforce: "pre", ...mdx(options) });

export const effectUiMarkdownOptions = (siteRemarkPlugins: PluggableList): Options =>
  optionsOf(siteRemarkPlugins, {
    jsxImportSource: EFFECT_UI_RUNTIME,
    elementAttributeNameCase: "html",
    stylePropertyNameCase: "css",
    development: false,
  });

export const markdownPlugin = (siteRemarkPlugins: PluggableList): MarkdownPlugin =>
  pluginOf(optionsOf(siteRemarkPlugins, {}));

export const effectUiMarkdownPlugin = (siteRemarkPlugins: PluggableList): MarkdownPlugin =>
  pluginOf(effectUiMarkdownOptions(siteRemarkPlugins));
