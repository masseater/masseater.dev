import { String as Str, pipe } from "effect";

import { categoryDirectory } from "./category.ts";
import type { Entry } from "./entry.ts";

/** @hime5 portfolio.content.content-root */
const CONTENT_ROOT = "/content/";

/** @hime5 portfolio.content.extension */
const EXTENSION = ".md";

export const contentPath = ({
  category,
  slug,
}: Readonly<Pick<Entry, "category" | "slug">>): string =>
  `${CONTENT_ROOT}${categoryDirectory[category]}/${slug}${EXTENSION}`;

export const contentLocation = (path: string): readonly string[] =>
  pipe(path, Str.slice(CONTENT_ROOT.length, -EXTENSION.length), Str.split("/"));
