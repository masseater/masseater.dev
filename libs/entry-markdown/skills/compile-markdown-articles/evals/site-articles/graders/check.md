---
type: llm
focus: trace
---

[The task check](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.ts), the describe block `skill task: compile-markdown-articles`, calls `plugin` with a remark plugin that turns `ping` into `pong`, runs the `transform` of the returned plugin on an article with frontmatter, a heading and a footnote, and compares the `enforce`, the source of the first import, the text and the two exports.

To grade a solution, run `ENTRY_MARKDOWN_COMPILE_MARKDOWN_ARTICLES_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the check](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.ts), which reads its inputs from [the fixture](github:masseater/masseater.dev/libs/entry-markdown/src/skill-tasks.test.fixture.ts). The reference solution, `effectUiMarkdownPlugin`, passes. The mistakes the skill warns about fail: `mdx(effectUiMarkdownOptions(plugins))` has no `enforce`, a `jsxImportSource` set to `@r_masseater/entry-markdown` imports a `jsx-runtime` that the package does not have, `effectUiMarkdownPlugin([])` leaves `ping` as it is, and `mdx({ jsxImportSource, remarkPlugins })` exports no `frontmatter`.
