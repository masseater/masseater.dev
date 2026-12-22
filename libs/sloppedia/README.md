# @r_masseater/sloppedia

A Wikipedia-like skin for a personal encyclopedia written in Markdown. It reads the frontmatter of the articles into a list and shows the pages as Effect UI views built from the plover design system: an article page with an infobox, a table of contents and categories, a main page and a category index.

```sh
vp add @r_masseater/sloppedia @r_masseater/plover lucide @paper-design/shaders
```

`effect`, `lucide`, `@paper-design/shaders` and `@distilled.cloud/cloudflare` are peers too, so add them when the project does not have them yet. You need Node.js 26.13.1 or newer.

## Core Concepts

- **Wiki definition**: the name, base path and messages of one encyclopedia, made by `defineSloppedia`.
- **Article**: a Markdown file whose frontmatter matches the schema and is published.
- **Infobox**: the labeled rows shown beside an article.

## Configure the wiki

`defineSloppedia` takes the `name` and `basePath` of the wiki and a `tagline` that returns the localized text under the name. `logoLetter` defaults to the first character of the name. `home` adds a link back to the rest of the site to the navigation.

`githubSource` returns the `sourceOf` and `historyOf` options that point each article to its file and its commit history on GitHub, in the `main` branch and for `.md` files unless you give `branch` and `extension`. Without them the article page shows no source or history link.

`siteMessages()` is the plover message catalog of the labels the views show, in `ja` and `en` with `ja` as the default. Use it for the titles of your pages.

```ts
import { verbatim } from "@r_masseater/plover";
import { defineSloppedia, githubSource } from "@r_masseater/sloppedia";

const wiki = defineSloppedia({
  name: "Notes",
  tagline: () => verbatim("Things I looked up"),
  basePath: "/wiki",
  home: { label: "Top", href: "/" },
  ...githubSource({ repository: "https://github.com/acme/site", directory: "content" }),
});
```

Write `basePath` and `repository` without a trailing slash.

## Read the articles

The schema that `frontmatterSchema()` returns describes what an article file starts with: `title`, `description`, `date` and `updated` as `YYYY-MM-DD`, `tags`, `published`, and the `infobox` rows with a `label`, a `value` and an optional `href`. `tags` and `infobox` default to empty lists.

`articlesOf` takes an object that maps the path of each article file to its frontmatter and returns the published articles, newest `date` first. The slug is the file name without `.md` or `.mdx`. It fails with a `SchemaError` when one frontmatter does not match the schema. The `@r_masseater/sloppedia/schema` entry exports `frontmatterSchema`, `articleSchema` and `articlesOf` without the views.

`headingsOf` turns the table of contents of a compiled article into the headings that `ArticleView` lists.

```ts
import { articlesOf } from "@r_masseater/sloppedia";
import { Effect } from "effect";

const articles = await Effect.runPromise(
  articlesOf({
    "content/espresso.md": {
      title: "Espresso",
      description: "A strong coffee made under pressure.",
      date: "2026-03-02",
      updated: "2026-03-09",
      tags: ["Coffee"],
      published: true,
      infobox: [{ label: "Origin", value: "Italy" }],
    },
  }),
);
```

## Show the pages

`WikiLayout` wraps every page with the header that holds the logo, the name, the tagline and the navigation. `MainView` shows a box of the newest articles and a box of picked ones, `CategoriesView` lists the articles under each tag, and `ArticleView` shows one article with its infobox, table of contents, categories and last update. Each view takes the `html` of an Effect UI view and the `config` from `defineSloppedia`.

```ts
import { MainView, WikiLayout } from "@r_masseater/sloppedia";
import type { Html } from "effect/ui/html";

const mainPage = <Msg>(html: Html.H<Msg>) =>
  WikiLayout({ html, config: wiki, children: [MainView({ html, config: wiki, articles })] });
```

## Agent skills

The package ships the agent skills `write-encyclopedia-articles` and `build-wiki-site`. Add `permissions: { "@r_masseater/sloppedia": { skills: true } }` to `pnpm-workspace.yaml` and `vp install` links them into the skill directories of your agents.

## License

[MIT](LICENSE)
