# List the articles of a coffee wiki

A site keeps its articles as Markdown files in `content/`. Write a module that exports `frontmatters`, the object that maps the path of each file to its frontmatter, so that `articlesOf` returns the two published articles, newest first:

- `content/espresso.md` is titled `Espresso`, described as `A strong coffee made under pressure.`, written on `2026-03-02`, last edited on `2026-03-09`, in the category `Coffee` and published. Its infobox has the row `Origin` with the value `Italy` that links to `https://en.wikipedia.org/wiki/Italy`, and the row `First machine` with the value `1901`.
- `content/moka-pot.mdx` is titled `Moka pot`, described as `A stovetop coffee maker.`, written on `2026-01-15`, last edited on `2026-03-20`, in the categories `Coffee` and `Tools` and published. It has no infobox.
- `content/cold-brew.md` is titled `Cold brew`, described as `Coffee steeped in cold water.`, written and last edited on `2026-04-01`. It is not published yet, so it stays out of the list.

## Starting files

A project with `@r_masseater/sloppedia` installed and no module yet.

## Check

[The task check](../../../src/skill-tasks.test.ts), the describe block `skill task: write-encyclopedia-articles`, passes `frontmatters` to `articlesOf` and compares the list it returns with the two expected articles: their slugs, the order, every field and the infobox rows.

To grade a solution, run `SLOPPEDIA_WRITE_ENCYCLOPEDIA_ARTICLES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the fixture](../../../src/skill-tasks.test.fixture.ts). The reference solution, `ARTICLES_REFERENCE` of the fixture, passes. The mistakes the skill warns about fail: an article without `published`, a date written as `2026/03/02`, an infobox value that is the number `1901`, a file named `moka-pot.markdown` that keeps its extension in the slug, and the day of the last edit in `date`, which moves `moka-pot` ahead of `espresso`.
