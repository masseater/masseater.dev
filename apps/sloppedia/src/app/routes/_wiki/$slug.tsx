import { createFileRoute } from "@tanstack/react-router";

import { articleHead, ArticlePage, loadArticle } from "#/pages/article/index.ts";

export const Route = createFileRoute("/_wiki/$slug")({
  loader: ({ params }) => loadArticle(params),
  head: ({ loaderData }) => articleHead(loaderData),
  component: ArticlePage,
});
