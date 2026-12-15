import { Access, Query } from "@masseater.dev/plover";
import { ArticleSchema, articlesOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { Frontmatter } from "@masseater.dev/sloppedia/schema";
import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

const frontmatters = (): Record<string, unknown> =>
  import.meta.glob<unknown>("/content/*.md", {
    eager: true,
    import: "frontmatter",
    query: "?meta",
  });

export const hasArticle = (slug: string): boolean =>
  Option.isSome(Option.fromNullishOr(frontmatters()[`/content/${slug}.md`]));

/** @hime5 sloppedia.articles.most-articles */
const MOST_ARTICLES = 1000;

/** @stability experimental */
export class ListArticles extends Query.Service<ListArticles>()({
  access: Access.public,
  success: Schema.Array(ArticleSchema),
  maxItems: MOST_ARTICLES,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 sloppedia.articles.list-articles-layer
 * @stability experimental
 */
export const listArticlesLayer = ListArticles.toLayer(
  Effect.succeed(() => Effect.suspend(() => articlesOf(frontmatters())).pipe(Effect.orDie)),
);

/** @hime5 sloppedia.articles.content-prefix */
const CONTENT_PREFIX = "/content/";

/** @hime5 sloppedia.articles.markdown-extension */
const MARKDOWN_EXTENSION = ".md";

const slugOf = (path: string): Option.Option<string> =>
  pipe(
    Option.liftPredicate(
      path,
      (candidate) =>
        Str.startsWith(CONTENT_PREFIX)(candidate) && Str.endsWith(MARKDOWN_EXTENSION)(candidate),
    ),
    Option.map((candidate) =>
      Str.slice(CONTENT_PREFIX.length, candidate.length - MARKDOWN_EXTENSION.length)(candidate),
    ),
    Option.filter(Str.isNonEmpty),
  );

export const articleSlugs = (): readonly string[] =>
  Arr.flatMap(Rec.keys(frontmatters()), (path) => Option.toArray(slugOf(path)));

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
