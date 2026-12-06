# @masseater.dev/zenn-markdown

This workspace is the textlint plugin that the root `vite.config.ts` gives to the Zenn articles and books in `apps/zenn-articles/`.

- It blanks the `:::` fences of Zenn's containers and the sizes such as `=300x` after the path of an image before the Markdown plugin reads the text, so the lines keep their places and the checks read the text inside a container.
