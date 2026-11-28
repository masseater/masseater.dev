import { Schema } from "effect";

import { sectionMeta } from "#/shared/config/index.ts";
import type { Section } from "#/shared/config/index.ts";

export const categories = ["blogs", "slog"] as const satisfies readonly Section[];

export const CategorySchema = Schema.Literals(categories);

export type Category = typeof CategorySchema.Type;

export type Layout = "cards" | "feed";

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
