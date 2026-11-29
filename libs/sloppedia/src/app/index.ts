export {
  ArticleSchema,
  articlesOf,
  Frontmatter,
  InfoboxRowSchema,
  newestFirst,
} from "#/entities/article/index.ts";
export type { Article, InfoboxRow } from "#/entities/article/index.ts";
export { categoriesOf, randomOf, recentOf } from "#/entities/article/index.ts";
export type { WikiCategory } from "#/entities/article/index.ts";
export { defaultLabels, defineSloppedia, githubSource, targets } from "#/shared/config/index.ts";
export type {
  GitHubSource,
  HomeLink,
  Labels,
  SloppediaConfig,
  SloppediaOptions,
  Target,
} from "#/shared/config/index.ts";
export { headingsOf, numbered } from "#/entities/article/index.ts";
export type { Heading, Level, NumberedHeading } from "#/entities/article/index.ts";
/** @stability experimental */
export { ArticleView } from "#/pages/article/index.ts";
/** @stability experimental */
export { CategoriesView } from "#/pages/categories/index.ts";
/** @stability experimental */
export { MainView } from "#/pages/main/index.ts";
/** @stability experimental */
export { WikiLayout } from "#/widgets/wiki/index.ts";
