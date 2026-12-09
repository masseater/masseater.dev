import { groupOf } from "@r_masseater/node-repo/text";
import { Array as Arr, Option, Record as Rec, Schema, pipe } from "effect";
import { Route } from "effect/ui";

/** @hime5 sloppedia.routes.file */
const FILE = /^\/content\/(?<slug>.+)\.md$/u;

const slugOfFile = (file: string): Option.Option<string> => groupOf("slug")(FILE.exec(file));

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
