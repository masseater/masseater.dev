A site built with Vite+ draws its articles with Effect UI, and its own remark plugins come as a list. Write a module that exports `plugin`, a function that takes that list and returns the Vite plugin that compiles the site's `.md` files, so that:

- The plugin runs before the other plugins: its `enforce` is `pre`.
- The compiled module imports its JSX runtime from `@r_masseater/entry-markdown/effect-ui/jsx-runtime`.
- The remark plugins of the site run on the article.
- The module exports `frontmatter` and `tableOfContents`.

## Starting files

A project with `@r_masseater/entry-markdown` installed and no module yet.
