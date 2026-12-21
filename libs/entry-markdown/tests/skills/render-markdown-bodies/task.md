# Draw a compiled article inside a page

The compiled Markdown articles of a site are given as loaders keyed by path, in the form `import.meta.glob` returns, and the article `hello` is at `/content/blogs/hello.md`. Write a module that exports `drawArticle(loaders, slug)`, which returns an `Effect` of the content of the article as `Drawn`, so that:

- The body is loaded through `bodyStore` before it is read.
- The article is drawn with `markdownViews`.
- The heading, the footnote preview, the lazy image and the scrolling table of the article come out.

## Starting files

A project with `@r_masseater/entry-markdown` installed and no module yet.

## Check

[The task check](../../../src/skill-tasks.test.ts), the describe block `skill task: render-markdown-bodies`, calls `drawArticle` with loaders of an article that has a heading, a footnote, a table and an image, renders the result with Effect UI on the server, and looks for the heading, the footnote trigger, the lazy image and the table container.

To grade a solution, run `ENTRY_MARKDOWN_RENDER_MARKDOWN_BODIES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the check](../../../src/skill-tasks.test.ts), which reads its inputs from [the fixture](../../../src/skill-tasks.test.fixture.ts). The reference solution, `store.preload(path)` followed by `findLoaded(path)` and `body.default({ components: markdownViews })`, passes. The mistakes the skill warns about fail: reading with `findLoaded` before any `preload` draws nothing, components without `markdownViews` throw that `FootnoteRef` is not defined, and a path without the leading slash of the glob key finds no body.
