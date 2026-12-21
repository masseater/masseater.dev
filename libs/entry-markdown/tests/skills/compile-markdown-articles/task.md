# Compile a site's Markdown articles for Effect UI

A site built with Vite+ draws its articles with Effect UI, and its own remark plugins come as a list. Write a module that exports `plugin`, a function that takes that list and returns the Vite plugin that compiles the site's `.md` files, so that:

- The plugin runs before the other plugins: its `enforce` is `pre`.
- The compiled module imports its JSX runtime from `@r_masseater/entry-markdown/effect-ui/jsx-runtime`.
- The remark plugins of the site run on the article.
- The module exports `frontmatter` and `tableOfContents`.

## Starting files

A project with `@r_masseater/entry-markdown` installed and no module yet.

## Check

[The task check](../../../src/skill-tasks.test.ts), the describe block `skill task: compile-markdown-articles`, calls `plugin` with a remark plugin that turns `ping` into `pong`, runs the `transform` of the returned plugin on an article with frontmatter, a heading and a footnote, and compares the `enforce`, the source of the first import, the text and the two exports.

To grade a solution, run `ENTRY_MARKDOWN_COMPILE_MARKDOWN_ARTICLES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the check](../../../src/skill-tasks.test.ts), which reads its inputs from [the fixture](../../../src/skill-tasks.test.fixture.ts). The reference solution, `effectUiMarkdownPlugin`, passes. The mistakes the skill warns about fail: `mdx(effectUiMarkdownOptions(plugins))` has no `enforce`, `markdownPlugin` imports `react/jsx-runtime`, a `jsxImportSource` set to `@r_masseater/entry-markdown` imports a `jsx-runtime` that the package does not have, `effectUiMarkdownPlugin([])` leaves `ping` as it is, and `mdx({ jsxImportSource, remarkPlugins })` exports no `frontmatter`.
