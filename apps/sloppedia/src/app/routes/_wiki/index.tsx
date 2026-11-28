import { createFileRoute } from "@tanstack/react-router";

import { loadArticles, mainHead, MainPage } from "#/pages/main/index.ts";

export const Route = createFileRoute("/_wiki/")({
  loader: loadArticles,
  head: () => mainHead,
  component: MainPage,
});
