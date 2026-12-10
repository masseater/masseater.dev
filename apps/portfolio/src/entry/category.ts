import { Array as Arr, Schema } from "effect";
import type { Option } from "effect";

import { sectionMeta } from "#/config/index.ts";
import type { Section } from "#/config/index.ts";

/** @hime5 portfolio.category.categories */
export const categories = ["blogs", "slog"] as const satisfies readonly Section[];

export const CategorySchema = Schema.Literals(categories);

export type Category = typeof CategorySchema.Type;

/** @hime5 portfolio.category.category-directory */
export const categoryDirectory = { blogs: "blogs", slog: "slogs" } as const satisfies Record<
  Category,
  string
>;

export const categoryOfDirectory = (directory: string): Option.Option<Category> =>
  Arr.findFirst(categories, (category) => categoryDirectory[category] === directory);

/** @hime5 portfolio.entry.category.layout */
export type Layout = "cards" | "feed";

/** @hime5 portfolio.category.category-meta */
export const categoryMeta = {
  blogs: { ...sectionMeta.blogs, schemaType: "BlogPosting", layout: "cards" },
  slog: { ...sectionMeta.slog, schemaType: "BlogPosting", layout: "feed" },
} as const satisfies Record<
  Category,
  Readonly<{
    title: string;
    description: string;
    schemaType: "BlogPosting";
    layout: Layout;
  }>
>;
