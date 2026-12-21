/** @hime5 entry-markdown.skill-tasks-fixture.runtime */
export const RUNTIME = "@r_masseater/entry-markdown/effect-ui";

/** @hime5 entry-markdown.skill-tasks-fixture.shiki-load */
export const SHIKI_LOAD = 30_000;

/** @hime5 entry-markdown.skill-tasks-fixture.slug */
export const SLUG = "hello";

/** @hime5 entry-markdown.skill-tasks-fixture.compile-article */
export const COMPILE_ARTICLE = `---
title: 記事
---

# 見出し

ping and a note[^1].

[^1]: 注釈
`;

/** @hime5 entry-markdown.skill-tasks-fixture.render-article */
export const RENDER_ARTICLE = `# 見出し

本文に注釈がある[^1]。

| 左 | 右 |
| :- | -: |
| a | b |

![図](/figure.png)

[^1]: 注釈の**中身**
`;
