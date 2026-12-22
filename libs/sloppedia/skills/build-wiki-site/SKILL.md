---
name: build-wiki-site
description: >
  Use when a site must show its articles as a Wikipedia-style wiki with @r_masseater/sloppedia:
  defineSloppedia and githubSource for the config, WikiLayout around the pages, and MainView,
  CategoriesView and ArticleView for the main page, the category index and an article. Covers
  basePath, the source and history links, headingsOf, the siteMessages catalog and the rule that
  basePath, repository and directory carry no stray slash.
---

# build-wiki-site

This skill exists to let an AI put the pages of a sloppedia wiki on a site with one config, so that every link of the wiki points at a page the site serves and every article links to its file on GitHub, instead of building the header, the lists and the article layout by hand.

## Setup

```sh
vp add @r_masseater/sloppedia @r_masseater/plover lucide @paper-design/shaders
```

`effect`, `lucide`, `@paper-design/shaders` and `@distilled.cloud/cloudflare` are peers too. The views are Effect UI views: each takes the `html` that a component's `view` receives and returns elements to put in it. The list of articles that the views take comes from `articlesOf`.

## Core patterns

### Define the config once

```ts
import { verbatim } from "@r_masseater/plover";
import { defineSloppedia, githubSource } from "@r_masseater/sloppedia";

export const wiki = defineSloppedia({
  name: "Notes",
  tagline: () => verbatim("Things I looked up"),
  basePath: "/wiki",
  home: { label: "Top", href: "/" },
  ...githubSource({ repository: "https://github.com/acme/site", directory: "content" }),
});
```

- `name`, `tagline` and `basePath` are required. `basePath` is the path the wiki is served from.
- `tagline` is a function that returns the localized text under the name: `verbatim` for fixed text, or the `text` of the site's own message catalog.
- `logoLetter` is the letter in the logo and defaults to the first character of `name`.
- `home` adds a link back to the rest of the site to the navigation. Without it that link is left out.
- `githubSource` returns `sourceOf` and `historyOf`, which link an article to `<repository>/blob/<branch>/<directory>/<slug><extension>` and to the matching `commits` page. `branch` defaults to `main` and `extension` to `.md`. Spread it into the options.

The wiki links to `<basePath>/` for the main page, `<basePath>/categories` for the category index, `<basePath>/<slug>` for an article and `<basePath>/categories#<tag>` for a tag. The routes of the site have to serve exactly these paths.

### Put the layout around every page

`WikiLayout` draws the header with the logo, the name, the tagline and the navigation. The views below return only the main part of a page, so wrap each of them once, for example in the layout of the site.

```ts
import { WikiLayout } from "@r_masseater/sloppedia";

WikiLayout({ html, config: wiki, children: [page] });
```

### Show the three pages

```ts
import { ArticleView, CategoriesView, MainView, headingsOf } from "@r_masseater/sloppedia";

MainView({ html, config: wiki, articles });
CategoriesView({ html, config: wiki, articles });
ArticleView({
  html,
  config: wiki,
  article,
  headings: headingsOf(tableOfContents),
  body: [html.p.children("The text of the article")],
});
```

- `articles` is the list from `articlesOf`, and `article` is one item of it.
- `MainView` shows the newest articles and a box of picked ones. `CategoriesView` lists the articles under each tag.
- `ArticleView` shows the infobox when the article has rows, the categories when it has tags, and the day of `updated`. It shows the source and history links only when the config has `sourceOf` and `historyOf`.
- `body` is the list of views that the article's Markdown renders to.
- `headingsOf` reads the table of contents of a compiled article, a list of `{ id, value, children? }` with `children` as `{ id, value }`, and returns the headings that `ArticleView` lists with section numbers. It drops the section with the id `footnote-label`, and anything that is not such a list gives no headings, so no table of contents is shown.

### Take the page titles from siteMessages

`siteMessages()` is the catalog of every label the views show, in `ja` and `en`, with `ja` as the default. Use it for the `<title>` of the pages so that they match the header.

```ts
import { siteMessages } from "@r_masseater/sloppedia";

siteMessages().text("mainPage");
siteMessages().text("categories");
```

## Common mistakes

### HIGH: Ending basePath with a slash

`basePath` is joined with `/` before each path, so `/wiki/` makes the links `/wiki//categories` and `/wiki//hello`, which are not the paths of the pages. Write `/wiki`.

### HIGH: A slash at the wrong end of repository or directory

`githubSource` joins `repository`, `branch`, `directory` and the slug with `/`. A `repository` that ends with a slash gives `https://github.com/acme/site//blob/main/content/hello.md`, and a `directory` that starts with one gives `blob/main//content`. Neither is the address of the file. Write `https://github.com/acme/site` and `content`.

### MEDIUM: Keeping the default branch and extension

`githubSource` assumes the branch `main` and `.md` files. A repository whose default branch is `trunk`, or whose articles are `.mdx` files, gets dead source and history links until `branch` and `extension` are given.

### MEDIUM: Leaving githubSource out

Without `sourceOf` and `historyOf` the article page has no source and no history link, and nothing reports it. Spread `githubSource` into `defineSloppedia` when the articles live on GitHub.
