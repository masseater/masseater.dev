# @r_masseater/entry-markdown

This workspace turns the Markdown articles of masseater.dev sites into pages and is published to npm as `@r_masseater/entry-markdown` so that sites in other repositories can use it.

- A site adds its own remark plugins to the common ones through `effectUiMarkdownPlugin`, or through `markdownPlugin` for a React site.
- `EFFECT_UI_RUNTIME` must stay equal to the `@r_masseater/entry-markdown/effect-ui` export, because the compiled modules import the `jsx-runtime` entry under it.
