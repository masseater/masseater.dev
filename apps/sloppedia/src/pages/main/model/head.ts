import { pageHead } from "#/shared/lib/index.ts";
import type { Head } from "#/shared/lib/index.ts";
import { wiki } from "#/shared/wiki/index.ts";

export const mainHead: Head = pageHead({
  title: wiki.labels.mainPage,
  description: wiki.tagline,
  path: "/",
  type: "website",
  extra: [],
});
