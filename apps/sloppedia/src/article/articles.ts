import { ArticleSchema, articlesOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Frontmatter } from "@masseater.dev/sloppedia/schema";
import { groupOf } from "@r_masseater/node-repo/text";
import { Array as Arr, Effect, Option, Record as Rec, Schema, pipe } from "effect";
import { Query } from "effect/ui";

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

/** @hime5 sloppedia.articles.slug */
const SLUG = /^\/content\/(?<slug>.+)\.md$/u;

export const articleSlugs = (): readonly string[] =>
  Arr.flatMap(Rec.keys(frontmatters()), (path) =>
    pipe(groupOf("slug")(SLUG.exec(path)), Option.toArray),
  );

const decodeFrontmatter = Schema.decodeUnknownOption(Frontmatter);

const publishedArticle =
  (slug: string) =>
  ({ published, ...article }: typeof Frontmatter.Type): Option.Option<Article> =>
    Option.liftPredicate({ slug, ...article }, () => published);

export const articleNamed = (slug: string): Option.Option<Article> =>
  pipe(
    Option.fromNullishOr(frontmatters()[`/content/${slug}.md`]),
    Option.flatMap(decodeFrontmatter),
    Option.flatMap(publishedArticle(slug)),
  );
