import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Frontmatter as ArticleFrontmatter } from "@masseater.dev/sloppedia/schema";
import { Effect, Schema } from "effect";

import { sectionPath } from "#/config/index.ts";

import type { Category } from "./category.ts";

/** @hime5 portfolio.entry.entry.stage-schema */
export const StageSchema = Schema.Enum({ article: "article", idea: "idea" } as const);

const Stage = StageSchema.pipe(
  Schema.withDecodingDefaultKey(Effect.succeed(StageSchema.enums.article)),
);

/**
 * @hime5 portfolio.entry.entry.frontmatter
 * @stability experimental
 */
export const Frontmatter = Schema.Struct({ ...ArticleFrontmatter.fields, stage: Stage });

/**
 * @hime5 portfolio.entry.entry
 * @stability experimental
 */
export type Entry = Readonly<
  Omit<typeof Frontmatter.Type, "published" | "stage"> & {
    category: Category;
    slug: string;
    status: "published" | "idea" | "draft";
  }
>;

/** @stability experimental */
export const shownTitle = (entry: Readonly<Pick<Entry, "title">>): LocalizedText =>
  verbatim(entry.title);

/** @stability experimental */
export const shownDescription = (entry: Readonly<Pick<Entry, "description">>): LocalizedText =>
  verbatim(entry.description);

/** @stability experimental */
export const entryPath = ({ category, slug }: Readonly<Pick<Entry, "category" | "slug">>): string =>
  `${sectionPath(category)}/${slug}`;

/** @stability experimental */
export const entryOgImagePath = (entry: Readonly<Pick<Entry, "category" | "slug">>): string =>
  `/og${entryPath(entry)}.png`;
