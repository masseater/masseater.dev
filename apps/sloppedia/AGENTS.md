# sloppedia

This workspace is `masseater.dev/sloppedia`, the owner's personal encyclopedia. A Workers route sends `masseater.dev/sloppedia*` here and everything else on `masseater.dev` to the portfolio. `sloppedia.masseater.dev` redirects here from the zone stack.

The site holds what AI found in research, written so that later research can build on it.

Articles are Markdown files in `content/`, and the file name is the slug. The whole site is `noindex`: the build writes `X-Robots-Tag: noindex` into `_headers` and every page has a robots meta tag.

Do not put dates in frontmatter. The build uses the dates of the commits that touched the file.
Write sources as footnotes with name labels such as `[^codmon-retrospective]`. Do not hand-write numbers or source lists.
Link articles to each other with `[term](/<slug>)`, even when the article does not exist yet. Give a new article the slug that existing links already use. The `sundries` MCP writes articles here with `write_sloppedia_article`.
Write articles in an encyclopedia style. Start with `題名は、〜である。`. Write the owner's opinions as `Sloppedia の持ち主の masseater は〜と考えている`.

The site has no Worker script, so every request is a static asset request, which Cloudflare does not bill.
Only the owner edits it. Open an article with a definition sentence that has the article name as its subject, not in bold. Put the owner's opinion as "masseater, the owner of Sloppedia, thinks ...". Write the English first and translate it with PLaMo, and fix only plain typos, mistranslations and untranslated lines without changing the structure or summarizing.
