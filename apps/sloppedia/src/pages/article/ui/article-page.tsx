import { ArticleView } from "@masseater.dev/sloppedia";
import { getRouteApi } from "@tanstack/react-router";
import type { ReactNode } from "react";

import { ArticleBody } from "#/entities/article/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

const route = getRouteApi("/_wiki/$slug");

export const ArticlePage = (): ReactNode => {
  const { article, headings } = route.useLoaderData();
  return (
    <ArticleView article={article} config={wiki} headings={headings}>
      <ArticleBody slug={article.slug} />
    </ArticleView>
  );
};
