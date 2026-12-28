The compiled Markdown articles of a site are given as loaders keyed by path, in the form `import.meta.glob` returns, and the article `hello` is at `/content/blogs/hello.md`. Write a module that exports `drawArticle(loaders, slug)`, which returns an `Effect` of the content of the article as `Drawn`, so that:

- The body is loaded through `bodyStore` before it is read.
- The article is drawn with `markdownViews`.
- The heading, the footnote preview, the lazy image and the scrolling table of the article come out.

## Starting files

A project with `@r_masseater/entry-markdown` installed and no module yet.
