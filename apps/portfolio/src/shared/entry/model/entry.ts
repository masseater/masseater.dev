import { Frontmatter as ArticleFrontmatter } from "@masseater.dev/sloppedia/schema";
import { Effect, Schema } from "effect";

import { sectionPath } from "#/shared/config/index.ts";

import type { Category } from "./category.ts";

const Stage = Schema.Literals(["article", "idea"]).pipe(
  Schema.withDecodingDefaultKey(Effect.succeed("article" as const)),
);

/** @stability experimental */
export const Frontmatter = Schema.Struct({ ...ArticleFrontmatter.fields, stage: Stage });

/** @stability experimental */
export type Entry = Readonly<
  Omit<typeof Frontmatter.Type, "published" | "stage"> & {
    category: Category;
    slug: string;
    status: "published" | "idea" | "draft";
  }
>;

/** @stability experimental */
export const entryPath = ({ category, slug }: Readonly<Pick<Entry, "category" | "slug">>): string =>
  `${sectionPath(category)}/${slug}`;

/** @stability experimental */
export const entryOgImagePath = (entry: Readonly<Pick<Entry, "category" | "slug">>): string =>
  `/og${entryPath(entry)}.png`;
