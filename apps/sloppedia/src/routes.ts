import { Array as Arr, Option, Record as Rec, Schema, String as Str, pipe } from "effect";
import { Route } from "effect/ui";

/** @hime5 sloppedia.routes.content-prefix */
const CONTENT_PREFIX = "/content/";

/** @hime5 sloppedia.routes.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

const slugOfFile = (file: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(
      file,
      (candidate) =>
        Str.startsWith(CONTENT_PREFIX)(candidate) && Str.endsWith(MARKDOWN_EXTENSION)(candidate),
    ),
    Option.map((candidate) =>
      Str.slice(CONTENT_PREFIX.length, candidate.length - MARKDOWN_EXTENSION.length)(candidate),
    ),
    Option.filter(Str.isNonEmpty),
  );

/** @hime5 sloppedia.routes.published */
const published: readonly string[] = pipe(
  import.meta.glob<Readonly<{ published?: boolean }>>("/content/*.md", {
    eager: true,
    import: "frontmatter",
    query: "?meta",
  }),
  Rec.filter((frontmatter) => frontmatter.published === true),
  Rec.keys,
  Arr.flatMap((file) => Option.toArray(slugOfFile(file))),
);

/** @hime5 sloppedia.routes.article-slug */
const ArticleSlug = Schema.String.check(
  Schema.makeFilter((slug: string) => Arr.contains(published, slug)),
);

/**
 * @hime5 sloppedia.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Main: Route.make("/"),
  Categories: Route.make("/categories"),
  Article: Route.make("/:slug", { params: { slug: ArticleSlug } }),
  Unknown: Route.make("/*"),
});
