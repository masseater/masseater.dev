# @r_masseater/entry-markdown

Turns the Markdown articles of a site into pages. A [Vite+](https://viteplus.dev/) plugin compiles each `.md` file to an [MDX](https://mdxjs.com/) module that exports its frontmatter with the dates of its Git history, its table of contents and footnotes that preview on hover, and Effect UI components built from the [plover](https://github.com/masseater/plover) design system draw the module.

```sh
vp add -D @r_masseater/entry-markdown @r_masseater/plover effect react
vp add -D @mdx-js/rollup @shikijs/rehype @stefanprobst/rehype-extract-toc rehype-slug remark-frontmatter remark-gfm remark-mdx-frontmatter simple-git yaml
```

`@r_masseater/plover`, `effect` and `react` are peers, and the packages of the second command are optional peers that only the `./vite`, `./remark-tree` and `./git-date` entries need. `@r_masseater/plover` is pinned to one version in `peerDependencies`, so install that version. You need Node.js 26.13.1 or newer.

Do not add `@distilled.cloud/cloudflare` to an app that does not import it. The package manager installs this peer by itself, and a version pinned in the app can move ahead of the one that Alchemy uses, which makes the deployment fail.

## Core Concepts

- **Compiled module**: each Markdown file becomes a module with its frontmatter, table of contents and body.
- **Views**: the Effect UI components that draw a compiled module.
- **Entry date**: `date` and `updated`, taken from the Git history of the file.

## Entries

- `@r_masseater/entry-markdown/vite` has `effectUiMarkdownPlugin(remarkPlugins)`, the Vite plugin for Effect UI. `effectUiMarkdownOptions(remarkPlugins)` returns the same options for `@mdx-js/mdx`, and `markdownPlugin(remarkPlugins)` keeps the default React runtime of MDX.
- `@r_masseater/entry-markdown/effect-ui` has `markdownViews`, the components that draw footnote previews, images and tables, and `drawChildren`, which draws the children of components of your own. Take the types from these functions, such as `Parameters<ReturnType<typeof drawChildren>>[0]` for the children.
- `@r_masseater/entry-markdown/effect-ui/jsx-runtime` has the `jsx`, `jsxs` and `Fragment` that the compiled modules import. Nothing imports it by hand.
- `@r_masseater/entry-markdown/remark-tree` has `mapTree`, `leafDirectiveAs`, `componentOf` and `labelOf` for writing a remark plugin that turns a directive into a component.
- `@r_masseater/entry-markdown/body-store` has `bodyStore`, which loads compiled bodies by path on demand.
- `@r_masseater/entry-markdown/git-date` has `entryDates(path)`, an Effect of the `date` and `updated` that the plugin writes into the frontmatter: the dates of the oldest and the newest commit of the file as `YYYY-MM-DD`, or today in UTC when Git has none. In a shallow clone, which holds only the newest commits, it stops with an error, so a CI job that builds the site runs `git fetch --unshallow --filter=blob:none origin` first.

## Compile the articles

Give `effectUiMarkdownPlugin` the remark plugins of the site. They run after the common ones, which are `remark-frontmatter`, the Git dates, `remark-mdx-frontmatter` and `remark-gfm`.

```ts
import { effectUiMarkdownPlugin } from "@r_masseater/entry-markdown/vite";
import remarkDirective from "remark-directive";
import { defineConfig } from "vite-plus";

import { remarkFigure } from "./src/remark-figure.ts";

export default defineConfig({
  plugins: [effectUiMarkdownPlugin([remarkDirective, remarkFigure])],
});
```

## Load and draw the bodies

`bodyStore` takes a function that returns the loaders of the compiled modules, such as `import.meta.glob`, and reads that function when the first body is looked up. `preload` loads a body, `findLoaded` returns it once loaded, and `markdownViews` goes into the `components` that the module is drawn with.

```ts
import { bodyStore } from "@r_masseater/entry-markdown/body-store";
import { markdownViews } from "@r_masseater/entry-markdown/effect-ui";
import type { MarkdownModule } from "@r_masseater/entry-markdown/effect-ui";
import { Option } from "effect";
import type { Effect } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

const store = bodyStore(() => import.meta.glob<MarkdownModule>("/content/*/*.md"));

export const preloadBody = (path: string): Effect.Effect<void> => store.preload(path);

export const drawBody = <Msg>(html: Html.H<Msg>, path: string): View.Children<Msg, never> =>
  Option.match(store.findLoaded(path), {
    onNone: () => [],
    onSome: (body) => body.default({ components: markdownViews() })(html),
  });
```

## Agent skills

The package ships the agent skills `compile-markdown-articles` and `render-markdown-bodies`. Add `permissions: { "@r_masseater/entry-markdown": { skills: true } }` to `pnpm-workspace.yaml` and `vp install` links them into the skill directories of your agents.

## License

[MIT](LICENSE)
