A site serves its wiki at `https://example.com/wiki`. The articles are `.mdx` files in the `content` directory of the GitHub repository `https://github.com/example/notes`, whose default branch is `trunk`. Write a module that exports `wiki`, the config that `defineSloppedia` returns, so that the pages built with it:

- Are named `Notes` and show the tagline `Things I looked up`.
- Link the logo to `/wiki/`, the category index to `/wiki/categories` and the article `hello` to `/wiki/hello`.
- Link the article `hello` to its file at `https://github.com/example/notes/blob/trunk/content/hello.mdx` and to its history at `https://github.com/example/notes/commits/trunk/content/hello.mdx`.
- Have a link labelled `Top` in the navigation that leads back to `/`.

## Starting files

A project with `@r_masseater/sloppedia` and `@r_masseater/plover` installed and no module yet.
