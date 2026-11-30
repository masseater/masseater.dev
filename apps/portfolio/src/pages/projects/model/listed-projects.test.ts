import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { projects } from "#/entities/project/index.ts";

import { listedProjects } from "./listed-projects.ts";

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
