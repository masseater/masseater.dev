---
type: llm
focus: trace
---

[The task check](github:masseater/masseater.dev/libs/sloppedia/src/skill-tasks.test.ts), the describe block `skill task: write-encyclopedia-articles`, passes `frontmatters` to `articlesOf` and compares the list it returns with the two expected articles: their slugs, the order, every field and the infobox rows.

To grade a solution, run `SLOPPEDIA_WRITE_ENCYCLOPEDIA_ARTICLES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the fixture](github:masseater/masseater.dev/libs/sloppedia/src/skill-tasks.test.fixture.ts). The reference solution, `ARTICLES_REFERENCE` of the fixture, passes. The mistakes the skill warns about fail: an article without `published`, a date written as `2026/03/02`, an infobox value that is the number `1901`, a file named `moka-pot.markdown` that keeps its extension in the slug, and the day of the last edit in `date`, which moves `moka-pot` ahead of `espresso`.
