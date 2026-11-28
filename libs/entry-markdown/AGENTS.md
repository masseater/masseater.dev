# @masseater.dev/entry-markdown

This workspace turns the Markdown articles of masseater.dev sites into pages. `./vite` compiles an article to an MDX module that exports its frontmatter with dates from git history, its table of contents and footnotes that preview on hover. `./ui` holds the React components those modules render with.

A site adds its own remark plugins to the common ones through `markdownPlugin`.
