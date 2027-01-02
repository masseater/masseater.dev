import { MARKDOWN_EXTENSION } from "@r_masseater/glossary";
import type { verbatim } from "@r_masseater/plover";
import { Option, String as Str, pipe } from "effect";

type LocalizedText = ReturnType<typeof verbatim>;

/** @hime5 sloppedia.config.target */
export type Target =
  | Readonly<{ page: "main" }>
  | Readonly<{ page: "categories" }>
  | Readonly<{ page: "category"; name: string }>
  | Readonly<{ page: "article"; slug: string }>
  | Readonly<{ page: "home" }>;

/** @hime5 sloppedia.config.home-link */
export type HomeLink = Readonly<{ label: string; href: string }>;

/**
 * @hime5 sloppedia.config.options
 * @stability experimental
 */
export type SloppediaOptions = Readonly<{
  name: string;
  tagline: () => LocalizedText;
  basePath: string;
  logoLetter?: string;
  home?: HomeLink;
  sourceOf?: (slug: string) => string;
  historyOf?: (slug: string) => string;
}>;

/**
 * @hime5 sloppedia.config.config
 * @stability experimental
 */
export type SloppediaConfig = Readonly<{
  name: string;
  tagline: () => LocalizedText;
  basePath: string;
  logoLetter: string;
  home: Option.Option<HomeLink>;
  sourceOf: Option.Option<(slug: string) => string>;
  historyOf: Option.Option<(slug: string) => string>;
}>;

/** @hime5 sloppedia.config.logo-letters */
const LOGO_LETTERS = 1;

/** @stability experimental */
export const defineSloppedia = (options: SloppediaOptions): SloppediaConfig => ({
  name: options.name,
  tagline: options.tagline,
  basePath: options.basePath,
  logoLetter: options.logoLetter ?? pipe(options.name, Str.takeLeft(LOGO_LETTERS)),
  home: Option.fromUndefinedOr(options.home),
  sourceOf: Option.fromUndefinedOr(options.sourceOf),
  historyOf: Option.fromUndefinedOr(options.historyOf),
});

/** @hime5 sloppedia.config.targets */
export const targets = {
  main: { page: "main" },
  categories: { page: "categories" },
  home: { page: "home" },
  category: (name: string): Target => ({ page: "category", name }),
  article: (slug: string): Target => ({ page: "article", slug }),
} as const satisfies Readonly<Record<string, Target | ((key: string) => Target)>>;

/** @hime5 sloppedia.config.github-source */
export type GitHubSource = Readonly<{
  repository: string;
  directory: string;
  branch?: string;
  extension?: string;
}>;

export const githubSource = ({
  repository,
  directory,
  branch = "main",
  extension = MARKDOWN_EXTENSION,
}: GitHubSource): Readonly<{
  sourceOf: (slug: string) => string;
  historyOf: (slug: string) => string;
}> => ({
  sourceOf: (slug) => `${repository}/blob/${branch}/${directory}/${slug}${extension}`,
  historyOf: (slug) => `${repository}/commits/${branch}/${directory}/${slug}${extension}`,
});
