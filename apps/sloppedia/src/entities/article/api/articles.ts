import { articlesOf } from "@masseater.dev/sloppedia";
import type { Article } from "@masseater.dev/sloppedia";
import { notFound } from "@tanstack/react-router";
import type { NotFoundError } from "@tanstack/react-router";
import type { Schema } from "effect";
import { Array as Arr, Effect, Option } from "effect";

const frontmatters = (): Record<string, unknown> =>
  import.meta.glob<unknown>("/content/*.md", {
    eager: true,
    import: "frontmatter",
    query: "?meta",
  });

export const allArticles: Effect.Effect<readonly Article[], Schema.SchemaError> = Effect.suspend(
  () => articlesOf(frontmatters()),
);

export const findArticle = (
  slug: string,
): Effect.Effect<Article, NotFoundError | Schema.SchemaError> =>
  allArticles.pipe(
    Effect.flatMap((articles) =>
      Effect.fromOption(Arr.findFirst(articles, (article) => article.slug === slug)).pipe(
        Effect.mapError(() => notFound()),
      ),
    ),
  );

export const hasArticle = (slug: string): boolean =>
  Option.isSome(Option.fromNullishOr(frontmatters()[`/content/${slug}.md`]));
