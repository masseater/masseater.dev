import { Query } from "@effect/ui";
import { ArticleSchema, articlesOf } from "@masseater.dev/sloppedia";
import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

const frontmatters = (): Record<string, unknown> =>
  import.meta.glob<unknown>("/content/*.md", {
    eager: true,
    import: "frontmatter",
    query: "?meta",
  });

export const hasArticle = (slug: string): boolean =>
  Option.isSome(Option.fromNullishOr(frontmatters()[`/content/${slug}.md`]));

/** @stability experimental */
export class ListArticles extends Query.Service<ListArticles>()("sloppedia/ListArticles", {
  success: Schema.Array(ArticleSchema),
  staleTime: "Infinity",
}) {
  public static readonly layer = this.toLayer(
    Effect.succeed(() => Effect.suspend(() => articlesOf(frontmatters())).pipe(Effect.orDie)),
  );
}

const SLUG = /^\/content\/(?<slug>.+)\.md$/u;

export const articleSlugs = (): readonly string[] =>
  Arr.flatMap(Rec.keys(frontmatters()), (path) =>
    pipe(
      Str.match(SLUG)(path),
      Option.flatMap(({ groups }) => Option.fromNullishOr(groups)),
      Option.flatMap(Rec.get("slug")),
      Option.toArray,
    ),
  );
