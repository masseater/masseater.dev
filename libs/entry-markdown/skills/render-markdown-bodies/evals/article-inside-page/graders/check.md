---
type: llm
focus: trace
---

[The task check](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.ts), the describe block `skill task: render-markdown-bodies`, calls `drawArticle` with loaders of an article that has a heading, a footnote, a table and an image, renders the result with Effect UI on the server, and looks for the heading, the footnote trigger, the lazy image and the table container.

To grade a solution, run `ENTRY_MARKDOWN_RENDER_MARKDOWN_BODIES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the check](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.ts), which reads its inputs from [the fixture](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.fixture.ts). The reference solution, `store.preload(path)` followed by `findLoaded(path)` and `body.default({ components: markdownViews })`, passes. The mistakes the skill warns about fail: reading with `findLoaded` before any `preload` draws nothing, components without `markdownViews` throw that `FootnoteRef` is not defined, and a path without the leading slash of the glob key finds no body.
