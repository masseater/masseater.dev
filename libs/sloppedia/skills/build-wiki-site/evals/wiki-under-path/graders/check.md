---
type: llm
focus: trace
---

[The task check](github:masseater/masseater.dev/libs/sloppedia/src/skill-tasks.test.ts), the describe block `skill task: build-wiki-site`, reads `wiki`, renders a `WikiLayout` that holds a `MainView` and the `ArticleView` of the article `hello` in English, and looks for the links above, the label `Top`, the navigation label `Notes navigation` and the tagline in the page.

To grade a solution, run `SLOPPEDIA_BUILD_WIKI_SITE_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the fixture](github:masseater/masseater.dev/libs/sloppedia/src/skill-tasks.test.fixture.ts). The reference solution, `WIKI_REFERENCE` of the fixture, passes. The mistakes the skill warns about fail: a `basePath` that ends with a slash makes the links `/wiki//categories`, a `repository` that ends with a slash or a `directory` that starts with one puts `//` into the source link, the default branch and extension of `githubSource` name `blob/main/content/hello.md`, and a config without `githubSource` has no source link.
