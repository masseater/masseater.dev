import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { projects } from "#/shared/project/index.ts";

import { listedProjects } from "./listed-projects.ts";

/** @hime5 portfolio.listed-projects.test.referenced */
const referenced = pipe(
  projects,
  Arr.map(({ name, blogs }) => ({
    name,
    blogs: pipe(
      blogs,
      Arr.map(({ category, slug }) => ({ category, slug, status: "published" })),
    ),
  })),
);

test("プロジェクトが参照するブログは、すべて公開済みの記事として載る", () => {
  expect(listedProjects).toMatchObject(referenced);
});
