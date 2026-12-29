A site keeps its articles as Markdown files in `content/`. Write a module that exports `frontmatters`, the object that maps the path of each file to its frontmatter, so that `articlesOf` returns the two published articles, newest first:

- `content/espresso.md` is titled `Espresso`, described as `A strong coffee made under pressure.`, written on `2026-03-02`, last edited on `2026-03-09`, in the category `Coffee` and published. Its infobox has the row `Origin` with the value `Italy` that links to `https://en.wikipedia.org/wiki/Italy`, and the row `First machine` with the value `1901`.
- `content/moka-pot.mdx` is titled `Moka pot`, described as `A stovetop coffee maker.`, written on `2026-01-15`, last edited on `2026-03-20`, in the categories `Coffee` and `Tools` and published. It has no infobox.
- `content/cold-brew.md` is titled `Cold brew`, described as `Coffee steeped in cold water.`, written and last edited on `2026-04-01`. It is not published yet, so it stays out of the list.

## Starting files

A project with `@r_masseater/sloppedia` installed and no module yet.
