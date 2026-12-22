---
name: render-markdown-bodies
description: >
  Use when a page of a site built with Vite+ and Effect UI must show a Markdown article that
  @r_masseater/entry-markdown compiled. Covers loading the compiled body by its path with
  bodyStore, drawing it with markdownViews and the components of the site, writing a component
  with drawChildren, and the mistakes that leave the page empty or make drawing throw: reading a
  body that was never preloaded, a path that is not a glob key, and components without
  markdownViews.
---

# render-markdown-bodies

This skill exists to let an AI draw a compiled Markdown article inside an Effect UI page, with footnote previews, images and tables drawn by the design system of the site, and without importing every article into the first bundle.

## Setup

```sh
vp add -D @r_masseater/entry-markdown @r_masseater/plover effect react
vp add -D @mdx-js/rollup @shikijs/rehype @stefanprobst/rehype-extract-toc rehype-slug remark-frontmatter remark-gfm remark-mdx-frontmatter simple-git yaml
```

The articles must be compiled by `effectUiMarkdownPlugin` of `@r_masseater/entry-markdown/vite`. The packages of the first command are peers, the second command installs the optional peers of the `./vite`, `./remark-tree` and `./git-date` entries, and `@r_masseater/plover` is pinned in the `peerDependencies` of the package. Do not add `@distilled.cloud/cloudflare` to an app that does not import it. The package manager installs this peer by itself, and a version pinned in the app can move ahead of the one that Alchemy uses, which makes the deployment fail.

## Core patterns

### Load the bodies by path

`bodyStore` takes a function that returns the loaders, which is `import.meta.glob` of the articles, and calls it when the first path is looked up. A key of the loaders is the path to use everywhere, such as `/content/blogs/hello.md`.

```ts
import { bodyStore } from "@r_masseater/entry-markdown/body-store";
import type { markdownViews } from "@r_masseater/entry-markdown/effect-ui";

type Views = ReturnType<typeof markdownViews>;
type Drawn = ReturnType<Views["img"]>;
type MarkdownModule = Readonly<{
  default: (
    props: Readonly<{ components: Readonly<Record<string, (props: never) => Drawn>> }>,
  ) => Drawn;
}>;

export const store = bodyStore(() => import.meta.glob<MarkdownModule>("/content/*/*.md"));
```

`store.preload(path)` is an `Effect` that loads the module once and keeps it. `store.findLoaded(path)` is an `Option` of the loaded module that is `None` until `preload` has finished, so run `preload` in the route's preparation, before the view. `store.find(path)` is an `Option` of the loader function and loads nothing.

### Draw a body

`body.default` takes the `components` and returns a function of `html`. Spread `markdownViews()`, which holds `FootnoteRef`, `img` and `table`, and add the components that the site's remark plugins produce.

```ts
import { markdownViews } from "@r_masseater/entry-markdown/effect-ui";
import type { Option } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { Figure } from "./figure.ts";
import type { store } from "./store.ts";

type MarkdownModule = Option.Option.Value<ReturnType<typeof store.findLoaded>>;

export const drawBody = <Msg>(html: Html.H<Msg>, body: MarkdownModule): View.Children<Msg, never> =>
  body.default({ components: { ...markdownViews(), Figure } })(html);
```

The module also exports `tableOfContents` when the plugin compiled it, so add `tableOfContents: unknown` to `MarkdownModule` when a page reads it.

### Write a component for a body

A component takes the props of the element and returns a function of `html`. `drawChildren(html)(children)` draws the children that MDX passes in.

```ts
import { drawChildren } from "@r_masseater/entry-markdown/effect-ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type Child = Parameters<ReturnType<typeof drawChildren>>[0];

export const Aside =
  ({ children }: Readonly<{ children?: Child }>) =>
  <Msg>(html: Html.H<Msg>): View.Children<Msg, never> => [
    html.aside.children(...drawChildren(html)(children)),
  ];
```

## Common mistakes

### HIGH: Reading a body that was not preloaded

`findLoaded` is synchronous and returns `None` until `preload` has finished, so a view that calls it first draws an empty page. Preload before the view runs, and draw only when `findLoaded` returns the module.

### HIGH: Drawing without markdownViews

`components: {}`, or only the components of the site, makes an article with a footnote throw ``Expected component `FootnoteRef` to be defined`` when `body.default` is called, and an article without one draws bare `img` and `table` elements instead of the design system's. Spread `markdownViews` and add the site's components to it.

### MEDIUM: A path that is not a glob key

`store.find("content/blogs/hello.md")` finds nothing for the key `/content/blogs/hello.md`, and `preload` of an unknown path succeeds without loading anything, so the page stays empty without an error. Build the path with the same leading slash and extension as the glob.
