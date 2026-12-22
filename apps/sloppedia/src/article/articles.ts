import { publicAccess, queryService } from "@r_masseater/plover";
import { articleSchema, articlesOf } from "@r_masseater/sloppedia";
import { frontmatterSchema } from "@r_masseater/sloppedia/schema";
import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";

/** @hime5 sloppedia.articles.article-schema */
const ArticleSchema = articleSchema();

/** @hime5 sloppedia.articles.frontmatter-schema */
const FrontmatterSchema = frontmatterSchema();

export type Article = typeof ArticleSchema.Type;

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
export class ListArticles extends queryService<ListArticles>()({
  access: publicAccess(),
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

const decodeFrontmatter = Schema.decodeUnknownOption(FrontmatterSchema);

const publishedArticle =
  (slug: string) =>
  ({ published, ...article }: typeof FrontmatterSchema.Type): Option.Option<Article> =>
    Option.liftPredicate({ slug, ...article }, () => published);

export const articleNamed = (slug: string): Option.Option<Article> =>
  pipe(
    Option.fromNullishOr(frontmatters()[`/content/${slug}.md`]),
    Option.flatMap(decodeFrontmatter),
    Option.flatMap(publishedArticle(slug)),
  );
