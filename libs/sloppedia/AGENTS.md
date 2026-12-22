# @r_masseater/sloppedia

This workspace shows the Markdown articles of a personal encyclopedia in a Wikipedia style, with an infobox, a table of contents, categories and a main page, and is published to npm so that sites in other repositories can use it.

- The `./schema` entry exports only the frontmatter schema, `ArticleSchema` and `articlesOf`, so that build code can read articles without loading the views.
- `@r_masseater/plover` and `effect` are peers, so an app brings its own copies.
- `@distilled.cloud/cloudflare` is a peer only to keep npm from picking a version that needs an older `effect`. The code does not import it, and an app that does not import it either must not pin it.
