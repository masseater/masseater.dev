import { pathToFileURL } from "node:url";

import { layer } from "@effect/vitest";
import { CurrentLocale, verbatim } from "@r_masseater/plover";
import {
  Array as Arr,
  Config,
  Effect,
  Layer,
  Option,
  Predicate,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { View } from "effect/ui";
import { Html, HtmlServer } from "effect/ui/html";
import { expect } from "vite-plus/test";

import type { SloppediaConfig } from "#/config/index.ts";
import {
  articleSchema,
  ArticleView,
  MainView,
  WikiLayout,
  articlesOf,
  defineSloppedia,
  githubSource,
} from "#/index.ts";

import {
  ARTICLES_REFERENCE,
  BASE_PATH_SLASH,
  DEFAULT_SOURCE,
  DIRECTORY_SLASH,
  MISSING_PUBLISHED,
  NO_SOURCE,
  NUMERIC_VALUE_ARTICLE,
  OTHER_EXTENSION,
  REPOSITORY_SLASH,
  SLASH_DATE,
  UPDATED_AS_DATE,
  WIKI_REFERENCE,
} from "./skill-tasks.test.fixture.ts";

type Article = ReturnType<typeof articleSchema>["Type"];

/** @hime5 sloppedia.skill-tasks.frontmatters */
type Frontmatters = Readonly<Record<string, unknown>>;

/** @hime5 sloppedia.skill-tasks.wiki-input */
type WikiInput = Readonly<{
  basePath: string;
  source?: Readonly<{ repository: string; directory: string; branch?: string; extension?: string }>;
}>;

const taggedError = Schema.TaggedError;

class GradeError extends taggedError<GradeError, { readonly brand: unique symbol }>()(
  "GradeError",
  { message: Schema.String },
) {}

/** @hime5 sloppedia.skill-tasks.articles-candidate-variable */
const ARTICLES_CANDIDATE_VARIABLE = "SLOPPEDIA_WRITE_ENCYCLOPEDIA_ARTICLES_CANDIDATE";

/** @hime5 sloppedia.skill-tasks.articles-export-name */
const ARTICLES_EXPORT_NAME = "frontmatters";

/** @hime5 sloppedia.skill-tasks.wiki-candidate-variable */
const WIKI_CANDIDATE_VARIABLE = "SLOPPEDIA_BUILD_WIKI_SITE_CANDIDATE";

/** @hime5 sloppedia.skill-tasks.wiki-export-name */
const WIKI_EXPORT_NAME = "wiki";

/** @hime5 sloppedia.skill-tasks.config-keys */
const CONFIG_KEYS = [
  "name",
  "tagline",
  "basePath",
  "logoLetter",
  "home",
  "sourceOf",
  "historyOf",
] as const;

/** @hime5 sloppedia.skill-tasks.expected-articles */
const EXPECTED_ARTICLES: readonly Article[] = [
  {
    slug: "espresso",
    title: "Espresso",
    description: "A strong coffee made under pressure.",
    date: "2026-03-02",
    updated: "2026-03-09",
    tags: ["Coffee"],
    infobox: [
      { label: "Origin", value: "Italy", href: "https://en.wikipedia.org/wiki/Italy" },
      { label: "First machine", value: "1901" },
    ],
  },
  {
    slug: "moka-pot",
    title: "Moka pot",
    description: "A stovetop coffee maker.",
    date: "2026-01-15",
    updated: "2026-03-20",
    tags: ["Coffee", "Tools"],
    infobox: [],
  },
];

/** @hime5 sloppedia.skill-tasks.hello */
const HELLO = {
  title: "Hello",
  description: "A greeting.",
  date: "2026-01-01",
  updated: "2026-01-02",
  tags: ["Greetings"],
  published: true,
} as const;

/** @hime5 sloppedia.skill-tasks.main-href */
const MAIN_HREF = 'href="/wiki/"';

/** @hime5 sloppedia.skill-tasks.source-href */
const SOURCE_HREF = 'href="https://github.com/example/notes/blob/trunk/content/hello.mdx"';

/** @hime5 sloppedia.skill-tasks.expected-hrefs */
const EXPECTED_HREFS = [
  MAIN_HREF,
  'href="/wiki/categories"',
  'href="/wiki/hello"',
  SOURCE_HREF,
  'href="https://github.com/example/notes/commits/trunk/content/hello.mdx"',
] as const;

/** @hime5 sloppedia.skill-tasks.expected-texts */
const EXPECTED_TEXTS = [">Top</a>", "Notes navigation", "Things I looked up"] as const;

const failed = (message: string): GradeError => GradeError.make({ message });

const messageOf = (graded: Effect.Effect<void, GradeError>): Effect.Effect<string> =>
  graded.pipe(
    Effect.as("the wrong solution passed"),
    Effect.catchTag("GradeError", ({ message }) => Effect.succeed(message)),
  );

const isFrontmatters = (value: unknown): value is Frontmatters => Predicate.isObject(value);

const isConfig = (value: unknown): value is SloppediaConfig =>
  pipe(
    CONFIG_KEYS,
    Arr.every((key) => Predicate.hasProperty(value, key)),
  );

const exported = <Value>(
  file: string,
  name: string,
  isValue: (value: unknown) => value is Value,
): Effect.Effect<Value, GradeError> =>
  Effect.tryPromise({
    try: (): Promise<unknown> => import(pathToFileURL(file).href),
    catch: (cause) => failed(`could not import ${file}: ${String(cause)}`),
  }).pipe(
    Effect.filterOrFail(
      (module): module is Readonly<Record<string, unknown>> => Predicate.hasProperty(module, name),
      () => failed(`${file} must export ${name}`),
    ),
    Effect.map((module) => module[name]),
    Effect.filterOrFail(isValue, () =>
      failed(`${file} must export ${name} in the form the task describes`),
    ),
  );

const candidateOf = (variable: string): Effect.Effect<Option.Option<string>> =>
  Config.option(Config.String(variable)).pipe(Effect.orElseSucceed(() => Option.none<string>()));

/** @hime5 sloppedia.skill-tasks.test.articles */
const ARTICLES = Schema.Array(articleSchema());

const encodeArticles = Schema.encodeEffect(Schema.fromJsonString(ARTICLES));

const sameArticles = Schema.toEquivalence(ARTICLES);

const mismatch = (articles: readonly Article[]): Effect.Effect<never, GradeError> =>
  Effect.all([encodeArticles(EXPECTED_ARTICLES), encodeArticles(articles)], {
    concurrency: 1,
  }).pipe(
    Effect.mapError(({ message }) => failed(message)),
    Effect.flatMap(([expected, got]) =>
      Effect.fail(failed(`expected the articles ${expected}, got ${got}`)),
    ),
  );

const gradeArticles = (frontmatters: Frontmatters): Effect.Effect<void, GradeError> =>
  articlesOf(frontmatters).pipe(
    Effect.mapError(({ message }) => failed(`articlesOf rejected the frontmatter: ${message}`)),
    Effect.filterOrElse((articles) => sameArticles(articles, EXPECTED_ARTICLES), mismatch),
    Effect.asVoid,
  );

const configOf = ({ basePath, source }: WikiInput): SloppediaConfig =>
  defineSloppedia({
    name: "Notes",
    tagline: () => verbatim("Things I looked up"),
    basePath,
    home: { label: "Top", href: "/" },
    ...(source && githubSource(source)),
  });

const rendered = (
  view: (html: Html.H<never>) => View.Children<never, never>,
): Effect.Effect<string> => {
  const Page = Html.component({
    name: "Page",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: {},
    view: (html) => html.div.children(...view(html)),
  });
  return HtmlServer.renderToHtml(Page, {}).pipe(
    Effect.map(({ html }) => html),
    Effect.provideService(CurrentLocale, Option.some("en")),
  );
};

const pageOf = (wiki: SloppediaConfig): Effect.Effect<string> =>
  articlesOf({ "content/hello.mdx": HELLO }).pipe(
    Effect.orDie,
    Effect.flatMap((articles) =>
      rendered((html) => [
        WikiLayout({
          html,
          config: wiki,
          children: [
            MainView({ html, config: wiki, articles }),
            ...pipe(
              articles,
              Arr.map((article) =>
                ArticleView({ html, config: wiki, article, headings: [], body: [] }),
              ),
            ),
          ],
        }),
      ]),
    ),
  );

const expectIncluded = (page: string, expected: string): Effect.Effect<void, GradeError> =>
  Effect.filterOrFail(Effect.succeed(page), Str.includes(expected), () =>
    failed(`expected the page to contain ${expected}`),
  ).pipe(Effect.asVoid);

const gradePage = (page: string): Effect.Effect<void, GradeError> =>
  Effect.forEach(
    Arr.appendAll(EXPECTED_HREFS, EXPECTED_TEXTS),
    (expected) => expectIncluded(page, expected),
    {
      discard: true,
      concurrency: 1,
    },
  );

const gradeWiki = (wiki: SloppediaConfig): Effect.Effect<void, GradeError> =>
  pageOf(wiki).pipe(Effect.flatMap(gradePage));

const pageOfInput = (input: WikiInput): Effect.Effect<string> => pageOf(configOf(input));

/** @hime5 sloppedia.skill-tasks.article-mistakes */
const ARTICLE_MISTAKES = [
  {
    name: "an article without published",
    input: MISSING_PUBLISHED,
    shown: ["articlesOf rejected the frontmatter", '["published"]'],
  },
  {
    name: "a date that is not YYYY-MM-DD",
    input: SLASH_DATE,
    shown: ["articlesOf rejected the frontmatter", '["date"]'],
  },
  {
    name: "an infobox value that is a number",
    input: NUMERIC_VALUE_ARTICLE,
    shown: ["articlesOf rejected the frontmatter", '["infobox"][0]["value"]'],
  },
  {
    name: "a file name that keeps its extension in the slug",
    input: OTHER_EXTENSION,
    shown: ["expected the articles", '"slug":"moka-pot.markdown"'],
  },
  {
    name: "the day of the last edit in date",
    input: UPDATED_AS_DATE,
    shown: [
      "expected the articles",
      '"slug":"moka-pot","title":"Moka pot","description":"A stovetop coffee maker.","date":"2026-03-20"',
    ],
  },
] as const;

/** @hime5 sloppedia.skill-tasks.wiki-mistakes */
const WIKI_MISTAKES = [
  {
    name: "a base path that ends with a slash",
    input: BASE_PATH_SLASH,
    shown: 'href="/wiki//categories"',
    missing: MAIN_HREF,
  },
  {
    name: "a repository that ends with a slash",
    input: REPOSITORY_SLASH,
    shown: 'href="https://github.com/example/notes//blob/trunk/content/hello.mdx"',
    missing: SOURCE_HREF,
  },
  {
    name: "a directory that starts with a slash",
    input: DIRECTORY_SLASH,
    shown: 'href="https://github.com/example/notes/blob/trunk//content/hello.mdx"',
    missing: SOURCE_HREF,
  },
  {
    name: "the default branch and extension of githubSource",
    input: DEFAULT_SOURCE,
    shown: 'href="https://github.com/example/notes/blob/main/content/hello.md"',
    missing: SOURCE_HREF,
  },
] as const;

layer(Layer.empty, { excludeTestServices: true })(
  "skill task: write-encyclopedia-articles",
  (it) => {
    it.effect("accepts frontmatter with every field in its form", () =>
      gradeArticles(ARTICLES_REFERENCE),
    );

    it.effect(`grades the module in ${ARTICLES_CANDIDATE_VARIABLE}`, () =>
      candidateOf(ARTICLES_CANDIDATE_VARIABLE).pipe(
        Effect.flatMap(
          Option.match({
            onNone: () => Effect.void,
            onSome: (file) =>
              exported(file, ARTICLES_EXPORT_NAME, isFrontmatters).pipe(
                Effect.flatMap(gradeArticles),
              ),
          }),
        ),
      ),
    );

    it.effect.each(ARTICLE_MISTAKES)("rejects $name", ({ input, shown }) =>
      Effect.gen(function* mistake() {
        const message = yield* messageOf(gradeArticles(input));

        yield* Effect.forEach(
          shown,
          (fragment) =>
            Effect.sync(() => {
              expect(message).toContain(fragment);
            }),
          { discard: true, concurrency: 1 },
        );
      }),
    );
  },
);

layer(Layer.empty, { excludeTestServices: true })("skill task: build-wiki-site", (it) => {
  it.effect("accepts a config with the base path and the GitHub source", () =>
    pageOfInput(WIKI_REFERENCE).pipe(Effect.flatMap(gradePage)),
  );

  it.effect(`grades the module in ${WIKI_CANDIDATE_VARIABLE}`, () =>
    candidateOf(WIKI_CANDIDATE_VARIABLE).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.void,
          onSome: (file) =>
            exported(file, WIKI_EXPORT_NAME, isConfig).pipe(Effect.flatMap(gradeWiki)),
        }),
      ),
    ),
  );

  it.effect.each(WIKI_MISTAKES)("rejects $name", ({ input, shown, missing }) =>
    Effect.gen(function* mistake() {
      const page = yield* pageOfInput(input);
      const message = yield* messageOf(gradePage(page));

      expect(page).toContain(shown);
      expect(message).toBe(`expected the page to contain ${missing}`);
    }),
  );

  it.effect("rejects a config without githubSource", () =>
    Effect.gen(function* noSource() {
      const page = yield* pageOfInput(NO_SOURCE);
      const message = yield* messageOf(gradePage(page));

      expect(page).not.toContain("View source");
      expect(message).toBe(`expected the page to contain ${SOURCE_HREF}`);
    }),
  );
});
