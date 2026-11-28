# sloppedia

This workspace is `sloppedia.masseater.dev`, the owner's personal encyclopedia. It holds what AI found in research, written so that later research can build on it.

Articles are Markdown files in `content/`, and the file name is the slug. `@masseater.dev/entry-markdown` compiles them and `@masseater.dev/sloppedia` draws the pages. The whole site is `noindex`: the build writes `X-Robots-Tag: noindex` into `_headers` and every page has a robots meta tag.

Do not put dates in frontmatter. The build uses the dates of the commits that touched the file.
Write sources as footnotes with name labels such as `[^codmon-retrospective]`. Do not hand-write numbers or source lists.
Link articles to each other with `[term](/<slug>)`, even when the article does not exist yet. Give a new article the slug that existing links already use. The `sundries` MCP writes articles here with `write_sloppedia_article`.
Write articles in an encyclopedia style. Start with `題名は、〜である。`. Write the owner's opinions as `Sloppedia の持ち主の masseater は〜と考えている`.

The site is an assets-only Worker with no script of its own, so every request is a static asset request, which Cloudflare does not bill.
