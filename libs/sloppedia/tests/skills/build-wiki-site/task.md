# Configure a wiki that is served under /wiki

A site serves its wiki at `https://example.com/wiki`. The articles are `.mdx` files in the `content` directory of the GitHub repository `https://github.com/example/notes`, whose default branch is `trunk`. Write a module that exports `wiki`, the config that `defineSloppedia` returns, so that the pages built with it:

- Are named `Notes` and show the tagline `Things I looked up`.
- Link the logo to `/wiki/`, the category index to `/wiki/categories` and the article `hello` to `/wiki/hello`.
- Link the article `hello` to its file at `https://github.com/example/notes/blob/trunk/content/hello.mdx` and to its history at `https://github.com/example/notes/commits/trunk/content/hello.mdx`.
- Have a link labelled `Top` in the navigation that leads back to `/`.

## Starting files

A project with `@r_masseater/sloppedia` and `@r_masseater/plover` installed and no module yet.

## Check

[The task check](../../../src/skill-tasks.test.ts), the describe block `skill task: build-wiki-site`, reads `wiki`, renders a `WikiLayout` that holds a `MainView` and the `ArticleView` of the article `hello` in English, and looks for the links above, the label `Top`, the navigation label `Notes navigation` and the tagline in the page.

To grade a solution, run `SLOPPEDIA_BUILD_WIKI_SITE_CANDIDATE=<module file> vp test run src/skill-tasks.test.ts` in the package directory. Without the variable it grades only the solutions in [the fixture](../../../src/skill-tasks.test.fixture.ts). The reference solution, `WIKI_REFERENCE` of the fixture, passes. The mistakes the skill warns about fail: a `basePath` that ends with a slash makes the links `/wiki//categories`, a `repository` that ends with a slash or a `directory` that starts with one puts `//` into the source link, the default branch and extension of `githubSource` name `blob/main/content/hello.md`, and a config without `githubSource` has no source link.
