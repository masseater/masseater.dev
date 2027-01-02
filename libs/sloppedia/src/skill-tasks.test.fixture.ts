/** @hime5 sloppedia.skill-tasks-fixture.espresso */
const ESPRESSO = {
  title: "Espresso",
  description: "A strong coffee made under pressure.",
  date: "2026-03-02",
  updated: "2026-03-09",
  tags: ["Coffee"],
  infobox: [
    { label: "Origin", value: "Italy", href: "https://en.wikipedia.org/wiki/Italy" },
    { label: "First machine", value: "1901" },
  ],
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.moka-pot */
const MOKA_POT = {
  title: "Moka pot",
  description: "A stovetop coffee maker.",
  date: "2026-01-15",
  updated: "2026-03-20",
  tags: ["Coffee", "Tools"],
  published: true,
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.cold-brew */
const COLD_BREW = {
  title: "Cold brew",
  description: "Coffee steeped in cold water.",
  date: "2026-04-01",
  updated: "2026-04-01",
  published: false,
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.articles-reference */
export const ARTICLES_REFERENCE = {
  "content/espresso.md": { ...ESPRESSO, published: true },
  "content/moka-pot.mdx": MOKA_POT,
  "content/cold-brew.md": COLD_BREW,
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.missing-published */
export const MISSING_PUBLISHED = {
  ...ARTICLES_REFERENCE,
  "content/espresso.md": ESPRESSO,
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.slash-date */
export const SLASH_DATE = {
  ...ARTICLES_REFERENCE,
  "content/espresso.md": { ...ESPRESSO, date: "2026/03/02", published: true },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.numeric-value-article */
export const NUMERIC_VALUE_ARTICLE = {
  ...ARTICLES_REFERENCE,
  "content/espresso.md": {
    ...ESPRESSO,
    infobox: [{ label: "First machine", value: 1901 }],
    published: true,
  },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.other-extension */
export const OTHER_EXTENSION = {
  "content/espresso.md": ARTICLES_REFERENCE["content/espresso.md"],
  "content/moka-pot.markdown": MOKA_POT,
  "content/cold-brew.md": COLD_BREW,
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.updated-as-date */
export const UPDATED_AS_DATE = {
  ...ARTICLES_REFERENCE,
  "content/moka-pot.mdx": { ...MOKA_POT, date: MOKA_POT.updated },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.wiki-reference */
export const WIKI_REFERENCE = {
  basePath: "/wiki",
  source: {
    repository: "https://github.com/example/notes",
    directory: "content",
    branch: "trunk",
    extension: ".mdx",
  },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.base-path-slash */
export const BASE_PATH_SLASH = { ...WIKI_REFERENCE, basePath: "/wiki/" } as const;

/** @hime5 sloppedia.skill-tasks-fixture.repository-slash */
export const REPOSITORY_SLASH = {
  ...WIKI_REFERENCE,
  source: { ...WIKI_REFERENCE.source, repository: "https://github.com/example/notes/" },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.directory-slash */
export const DIRECTORY_SLASH = {
  ...WIKI_REFERENCE,
  source: { ...WIKI_REFERENCE.source, directory: "/content" },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.default-source */
export const DEFAULT_SOURCE = {
  ...WIKI_REFERENCE,
  source: {
    repository: WIKI_REFERENCE.source.repository,
    directory: WIKI_REFERENCE.source.directory,
  },
} as const;

/** @hime5 sloppedia.skill-tasks-fixture.no-source */
export const NO_SOURCE = { basePath: WIKI_REFERENCE.basePath } as const;
