import { Route } from "@effect/ui";
import { Array as Arr, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

const FILE = /^\/content\/(?<slug>.+)\.md$/u;

const slugOfFile = (file: string): Option.Option<string> =>
  pipe(
    Str.match(FILE)(file),
    Option.flatMap(({ groups }) => Option.fromNullishOr(groups)),
    Option.flatMap(Rec.get("slug")),
  );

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

const ArticleSlug = Schema.String.check(
  Schema.makeFilter((slug: string) => Arr.contains(published, slug)),
);

/** @stability experimental */
export const AppRoute = Route.union({
  Main: Route.make("/"),
  Categories: Route.make("/categories"),
  Article: Route.make("/:slug", { params: { slug: ArticleSlug } }),
  Unknown: Route.make("/*"),
});
