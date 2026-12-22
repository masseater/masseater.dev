---
name: compile-markdown-articles
description: >
  Use when the Markdown articles of a site built with Vite+ and Effect UI must be compiled into
  modules with @r_masseater/entry-markdown. Covers registering effectUiMarkdownPlugin in
  vite.config.ts with the site's own remark plugins, what the common plugins add (frontmatter,
  Git dates, table of contents, footnote previews), and the mistakes that leave articles
  uncompiled: a plugin without enforce "pre", a wrong JSX import source and site plugins that
  never run.
---

# compile-markdown-articles

This skill exists to let an AI turn the `.md` files of a site into modules that carry their frontmatter, Git dates, table of contents and footnote previews, without wiring MDX, remark and rehype plugins by hand.

## Setup

```sh
vp add -D @r_masseater/entry-markdown @r_masseater/plover effect react
vp add -D @mdx-js/rollup @shikijs/rehype @stefanprobst/rehype-extract-toc rehype-slug remark-frontmatter remark-gfm remark-mdx-frontmatter simple-git yaml
```

The first command installs the peers and the second the optional peers of the `./vite`, `./remark-tree` and `./git-date` entries. `@r_masseater/plover` is pinned in the `peerDependencies` of the package, so install the version it lists. Do not add `@distilled.cloud/cloudflare` to an app that does not import it. The package manager installs this peer by itself, and a version pinned in the app can move ahead of the one that Alchemy uses, which makes the deployment fail.

## Core patterns

### Register the plugin

Give `effectUiMarkdownPlugin` the remark plugins of the site and put its result in `plugins` as it is.

```ts
import { effectUiMarkdownPlugin } from "@r_masseater/entry-markdown/vite";
import remarkDirective from "remark-directive";
import { defineConfig } from "vite-plus";

import { remarkFigure } from "./src/remark-figure.ts";

export default defineConfig({
  plugins: [effectUiMarkdownPlugin([remarkDirective, remarkFigure])],
});
```

The site's plugins run after `remark-frontmatter`, the Git dates, `remark-mdx-frontmatter` and `remark-gfm`, which the plugin already holds. `remark-directive` is not among them, so list it before a plugin that reads directives.

### What every compiled module exports

- `frontmatter` holds the YAML block with `date` and `updated` added from `git log --follow`: the oldest and the newest commit date as `YYYY-MM-DD`, or today in UTC when the file has no commit yet.
- `tableOfContents` is the nested list of headings with `depth`, `value`, `id` and `children`. Headings get ids from their text.
- A footnote becomes a `FootnoteRef` component with `href`, `id` and `label`, and its text as children. The footnote section is titled 出典.
- A table after a heading gets `aria-labelledby` pointing at that heading, and code blocks are highlighted with the `github-light` theme of Shiki.
- Table alignment is written as `text-align` and attributes as `class`, because the options set `elementAttributeNameCase` to `html` and `stylePropertyNameCase` to `css`.

The compiled module imports its JSX runtime from `@r_masseater/entry-markdown/effect-ui/jsx-runtime`, and drawing it needs `FootnoteRef` in the `components`, which `markdownViews` of `@r_masseater/entry-markdown/effect-ui` provides.

### Add a syntax of the site

`@r_masseater/entry-markdown/remark-tree` holds the helpers to turn a leaf directive such as `::figure[Caption]` into a component. The component must be in the `components` when the module is drawn.

```ts
import {
  componentOf,
  labelOf,
  leafDirectiveAs,
  mapTree,
} from "@r_masseater/entry-markdown/remark-tree";
import { Option } from "effect";
import type { Root } from "mdast";
import type { Plugin } from "unified";

export const remarkFigure: Plugin<[], Root> = () =>
  mapTree(
    leafDirectiveAs({
      directive: "figure",
      element: (node) =>
        Option.some(componentOf({ name: "Figure", attributes: { caption: labelOf(node) } })),
    }),
  );
```

### Compile outside Vite

`effectUiMarkdownOptions(remarkPlugins)` returns the same options for `evaluate` or `compile` of `@mdx-js/mdx`. Pass `Fragment`, `jsx` and `jsxs` of `@r_masseater/entry-markdown/effect-ui/jsx-runtime` to `evaluate`.

## Common mistakes

### HIGH: Building the plugin without enforce "pre"

`effectUiMarkdownPlugin` returns the MDX plugin with `enforce: "pre"`, so that it runs before the other plugins. Vite runs a plugin without `enforce` after its own core plugins, which is where `mdx(effectUiMarkdownOptions(plugins))` from `@mdx-js/rollup` lands, and so does a spread of the plugin that replaces `enforce`. Register the result of `effectUiMarkdownPlugin` unchanged.

### HIGH: Compiling for React instead of Effect UI

`markdownPlugin` keeps the default React runtime of MDX: the module imports `react/jsx-runtime` and writes `textAlign`, which Effect UI cannot draw. A `jsxImportSource` set by hand, such as `@r_masseater/entry-markdown`, names no `jsx-runtime` entry. Use `effectUiMarkdownPlugin` for an Effect UI site and leave the import source alone.

### HIGH: Building the site in a shallow clone

`actions/checkout` fetches one commit, so every article would get the date of the newest push. The build stops with an error that says so instead. Run `git fetch --unshallow --filter=blob:none origin` after the checkout in every job that builds the site, including the one that deploys it.

### HIGH: Leaving the remark plugins of the site out

`effectUiMarkdownPlugin([])` compiles `::figure[Caption]` as plain text, and a plugin that reads directives does nothing without `remark-directive` before it. Pass every plugin the articles rely on.

### MEDIUM: Calling mdx() with options written by hand

`mdx({ jsxImportSource, remarkPlugins })` compiles without the common plugins, so the module has no `frontmatter`, `tableOfContents` or `FootnoteRef`. Start from `effectUiMarkdownPlugin`, and add what the site needs through its remark plugins.

### MEDIUM: Writing dates in the frontmatter

`date` and `updated` are overwritten with the Git dates on every compile, so a date written by hand never shows. A new file that git has not committed gets today's date until its first commit.
