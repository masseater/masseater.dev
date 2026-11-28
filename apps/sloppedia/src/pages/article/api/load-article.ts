import type { Article, Heading } from "@masseater.dev/sloppedia";
import { Effect } from "effect";

import { findArticle, loadedHeadings, preloadBody } from "#/entities/article/index.ts";

export type FoundArticle = Readonly<{ article: Article; headings: readonly Heading[] }>;

export const loadArticle = ({ slug }: Readonly<{ slug: string }>): Promise<FoundArticle> =>
  Effect.runPromise(
    findArticle(slug).pipe(
      Effect.tap(() => preloadBody(slug)),
      Effect.map((article) => ({ article, headings: loadedHeadings(slug) })),
    ),
  );
