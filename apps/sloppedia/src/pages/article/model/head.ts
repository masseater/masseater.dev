import { Option } from "effect";

import type { FoundArticle } from "#/pages/article/api/load-article.ts";
import { notFoundHead, pageHead } from "#/shared/lib/index.ts";
import type { Head } from "#/shared/lib/index.ts";

export const articleHead = (loaded: FoundArticle | undefined): Head =>
  Option.match(Option.fromUndefinedOr(loaded), {
    onNone: () => notFoundHead,
    onSome: ({ article }) =>
      pageHead({
        title: article.title,
        description: article.description,
        path: `/${article.slug}`,
        type: "article",
        extra: [
          { property: "article:published_time", content: article.date },
          { property: "article:modified_time", content: article.updated },
        ],
      }),
  });
