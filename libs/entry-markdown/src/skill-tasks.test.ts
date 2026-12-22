import { layer } from "@effect/vitest";
import { evaluate } from "@mdx-js/mdx";
import mdx from "@mdx-js/rollup";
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
import { Html, HtmlServer } from "effect/ui/html";
import { expect } from "vite-plus/test";

import {
  effectUiMarkdownOptions,
  effectUiMarkdownPlugin,
  mapTree,
  markdownPlugin,
} from "#/compile-markdown/index.ts";
import type { drawChildren } from "#/draw-markdown/index.ts";
import { Fragment, jsx, jsxs, markdownViews } from "#/draw-markdown/index.ts";
import { bodyStore } from "#/load-bodies/index.ts";

import {
  COMPILE_ARTICLE,
  RENDER_ARTICLE,
  RUNTIME,
  SHIKI_LOAD,
  SLUG,
} from "./skill-tasks.test.fixture.ts";

type Drawn = Extract<Parameters<ReturnType<typeof drawChildren>>[0], (...args: never) => unknown>;

type Component<Input> = (props: Input) => Drawn;

/** @hime5 entry-markdown.skill-tasks.test.markdown-module */
type MarkdownModule = Readonly<{
  default: (props: Readonly<{ components: Readonly<Record<string, Component<never>>> }>) => Drawn;
  tableOfContents?: unknown;
}>;

type Content = Parameters<Parameters<typeof mapTree>[number]>[number];

type Text = Extract<Content, { type: "text" }>;

type PluggableList = Parameters<typeof effectUiMarkdownPlugin>[number];

/** @hime5 entry-markdown.skill-tasks.build */
type Build = (remarkPlugins: PluggableList) => unknown;

/** @hime5 entry-markdown.skill-tasks.loaders */
type Loaders = Readonly<Record<string, () => Promise<MarkdownModule>>>;

/** @hime5 entry-markdown.skill-tasks.draw-article */
type DrawArticle = (loaders: Loaders, slug: string) => Effect.Effect<Drawn>;

/** @hime5 entry-markdown.skill-tasks.components */
type Components = Readonly<Record<string, Component<never>>>;

type Store = ReturnType<typeof bodyStore<MarkdownModule>>;

/** @hime5 entry-markdown.skill-tasks.nothing */
const NOTHING: Drawn = () => [];

const isText: Predicate.Refinement<Content, Text> = (node) => node.type === "text";

const pingToPong = (node: Content): Content =>
  pipe(
    Option.liftPredicate(node, isText),
    Option.map((text): Content => ({
      ...text,
      value: Str.replace("ping", "pong")(text.value),
    })),
    Option.getOrElse(() => node),
  );

const remarkPing = (): ReturnType<typeof mapTree> => mapTree(pingToPong);

/** @hime5 entry-markdown.skill-tasks.site-plugins */
const SITE_PLUGINS: PluggableList = [remarkPing];

const pluginWithoutEnforce: Build = (remarkPlugins) => mdx(effectUiMarkdownOptions(remarkPlugins));

const pluginWithOwnImportSource: Build = (remarkPlugins) => ({
  enforce: "pre",
  ...mdx({
    ...effectUiMarkdownOptions(remarkPlugins),
    jsxImportSource: "@r_masseater/entry-markdown",
  }),
});

const pluginWithoutSitePlugins: Build = () => effectUiMarkdownPlugin([]);

const pluginWithOwnOptions: Build = (remarkPlugins) => ({
  enforce: "pre",
  ...mdx({ jsxImportSource: RUNTIME, remarkPlugins }),
});

const articlePath = (slug: string): string => `/content/blogs/${slug}.md`;

const drawnFrom = (store: Store, path: string, components: Components): Drawn =>
  Option.match(store.findLoaded(path), {
    onNone: () => NOTHING,
    onSome: (body) => body.default({ components }),
  });

const drawPreloaded: DrawArticle = (loaders, slug) => {
  const store = bodyStore(() => loaders);
  const path = articlePath(slug);
  return store.preload(path).pipe(Effect.map(() => drawnFrom(store, path, markdownViews())));
};

const drawWithoutPreload: DrawArticle = (loaders, slug) => {
  const store = bodyStore(() => loaders);
  const path = articlePath(slug);
  return Effect.sync(() => drawnFrom(store, path, markdownViews()));
};

const drawWithoutViews: DrawArticle = (loaders, slug) => {
  const store = bodyStore(() => loaders);
  const path = articlePath(slug);
  return store.preload(path).pipe(Effect.map(() => drawnFrom(store, path, {})));
};

const drawFromRelativePath: DrawArticle = (loaders, slug) => {
  const store = bodyStore(() => loaders);
  const path = pipe(articlePath(slug), Str.replace("/content/", "content/"));
  return store.preload(path).pipe(Effect.map(() => drawnFrom(store, path, markdownViews())));
};

/** @hime5 entry-markdown.test.skill-tasks.transformer */
type Transformer = Readonly<{ transform: (code: string, id: string) => Promise<unknown> }>;

const taggedError = Schema.TaggedError;

class GradeError extends taggedError<GradeError, { readonly brand: unique symbol }>()(
  "GradeError",
  { message: Schema.String },
) {}

/** @hime5 entry-markdown.test.skill-tasks.compile-candidate-variable */
const COMPILE_CANDIDATE_VARIABLE = "ENTRY_MARKDOWN_COMPILE_MARKDOWN_ARTICLES_CANDIDATE";

/** @hime5 entry-markdown.test.skill-tasks.render-candidate-variable */
const RENDER_CANDIDATE_VARIABLE = "ENTRY_MARKDOWN_RENDER_MARKDOWN_BODIES_CANDIDATE";

const failed = (message: string): GradeError => GradeError.make({ message });

const ensure = (holds: boolean, message: string): Effect.Effect<void, GradeError> =>
  Effect.filterOrFail(
    Effect.succeed(holds),
    (value) => value,
    () => failed(message),
  ).pipe(Effect.asVoid);

const messageOf = (graded: Effect.Effect<void, GradeError>): Effect.Effect<string> =>
  graded.pipe(
    Effect.as("the wrong solution passed"),
    Effect.catchTag("GradeError", ({ message }) => Effect.succeed(message)),
  );

const rejects = (graded: Effect.Effect<void, GradeError>, expected: string): Effect.Effect<void> =>
  messageOf(graded).pipe(
    Effect.flatMap((message) =>
      Effect.sync(() => {
        expect(message).toBe(expected);
      }),
    ),
  );

const loadedExport = <Value>(
  file: string,
  name: string,
  isValue: Predicate.Refinement<unknown, Value>,
): Effect.Effect<Value, GradeError> =>
  Effect.tryPromise({
    try: (): Promise<unknown> => import(new URL(file, "file:///").href),
    catch: (cause) => failed(`could not import ${file}: ${String(cause)}`),
  }).pipe(
    Effect.filterOrFail(
      (module): module is Readonly<Record<string, unknown>> => Predicate.hasProperty(module, name),
      () => failed(`${file} must export ${name}`),
    ),
    Effect.map((module) => module[name]),
    Effect.filterOrFail(isValue, () => failed(`${name} of ${file} is not a function`)),
  );

const gradeCandidate = <Value>({
  variable,
  name,
  isValue,
  grade,
}: Readonly<{
  variable: string;
  name: string;
  isValue: Predicate.Refinement<unknown, Value>;
  grade: (value: Value) => Effect.Effect<void, GradeError>;
}>): Effect.Effect<void, GradeError> =>
  Config.option(Config.String(variable)).pipe(
    Effect.orElseSucceed(() => Option.none<string>()),
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.void,
        onSome: (file) => loadedExport(file, name, isValue).pipe(Effect.flatMap(grade)),
      }),
    ),
  );

const isBuild = (value: unknown): value is Build => Predicate.isFunction(value);

const isDrawArticle = (value: unknown): value is DrawArticle => Predicate.isFunction(value);

const isMarkdownModule = (value: unknown): value is MarkdownModule =>
  Predicate.hasProperty(value, "default") && Predicate.isFunction(value.default);

const isTransformer = (value: unknown): value is Transformer =>
  Predicate.hasProperty(value, "transform") && Predicate.isFunction(value.transform);

const hasCode = (value: unknown): value is Readonly<{ code: string }> =>
  Predicate.hasProperty(value, "code") && Predicate.isString(value.code);

const enforceOf = (plugin: unknown): string =>
  pipe(
    Option.liftPredicate(plugin, (value): value is Readonly<{ enforce: unknown }> =>
      Predicate.hasProperty(value, "enforce"),
    ),
    Option.flatMap(({ enforce }) => Option.liftPredicate(enforce, Predicate.isString)),
    Option.getOrElse(() => "nothing"),
  );

const importSourceOf = (code: string): string =>
  pipe(
    code,
    Str.split("\n"),
    Arr.head,
    Option.flatMap((line) => pipe(line, Str.split('from "'), Arr.last)),
    Option.flatMap((rest) => pipe(rest, Str.split('"'), Arr.head)),
    Option.getOrElse(() => "nothing"),
  );

const compiled = (plugin: unknown): Effect.Effect<string, GradeError> =>
  Effect.succeed(plugin).pipe(
    Effect.filterOrFail(isTransformer, () => failed("the plugin has no transform function")),
    Effect.flatMap((transformer) =>
      Effect.tryPromise({
        try: () => transformer.transform(COMPILE_ARTICLE, articlePath(SLUG)),
        catch: (cause) => failed(`the plugin could not compile the article: ${String(cause)}`),
      }),
    ),
    Effect.filterOrFail(hasCode, () => failed("the plugin did not compile the article")),
    Effect.map(({ code }) => code),
  );

const gradePlugin = (build: Build): Effect.Effect<void, GradeError> => {
  const plugin = build(SITE_PLUGINS);
  const runtime = `${RUNTIME}/jsx-runtime`;
  return Effect.all(
    [
      ensure(enforceOf(plugin) === "pre", `expected enforce to be pre, got ${enforceOf(plugin)}`),
      compiled(plugin).pipe(
        Effect.flatMap((code) =>
          Effect.all(
            [
              ensure(
                importSourceOf(code) === runtime,
                `expected the module to import its JSX runtime from ${runtime}, got ${importSourceOf(code)}`,
              ),
              ensure(
                Str.includes("pong")(code) && !Str.includes("ping")(code),
                "expected the remark plugin of the site to turn ping into pong",
              ),
              ensure(
                Str.includes("export const frontmatter")(code),
                "expected the module to export frontmatter",
              ),
              ensure(
                Str.includes("export const tableOfContents")(code),
                "expected the module to export tableOfContents",
              ),
            ],
            { discard: true, concurrency: 1 },
          ),
        ),
      ),
    ],
    { discard: true, concurrency: 1 },
  );
};

const articleModule: Effect.Effect<MarkdownModule, GradeError> = Effect.tryPromise({
  try: () =>
    evaluate(
      { path: import.meta.filename, value: RENDER_ARTICLE },
      { ...effectUiMarkdownOptions([]), Fragment, jsx, jsxs },
    ),
  catch: (cause) => failed(`could not compile the article: ${String(cause)}`),
}).pipe(
  Effect.map((module): unknown => module),
  Effect.filterOrFail(isMarkdownModule, () => failed("the article has no default export")),
);

/** @hime5 entry-markdown.test.skill-tasks.article-loaders */
const LOADERS: Loaders = { [articlePath(SLUG)]: () => Effect.runPromise(articleModule) };

const renderedOf = (content: Drawn): Effect.Effect<string> => {
  const Article = Html.component({
    name: "Article",
    props: Schema.Struct({}),
    model: Schema.Struct({}),
    message: Schema.Never,
  }).make({
    init: () => ({}),
    update: {},
    view: (html) => html.article.children(...content(html)),
  });
  return HtmlServer.renderToHtml(Article, {}).pipe(Effect.map(({ html }) => html));
};

const gradeHtml = (html: string): Effect.Effect<void, GradeError> =>
  Effect.all(
    [
      ensure(
        Str.includes('<h1 id="見出し">見出し</h1>')(html),
        "expected the article to draw its heading",
      ),
      ensure(
        Str.includes("data-footnote-ref")(html) &&
          Str.includes('loading="lazy"')(html) &&
          Str.includes('data-slot="table-container"')(html),
        "expected the article to draw its footnote preview, image and table with markdownViews",
      ),
    ],
    { discard: true, concurrency: 1 },
  );

const gradeDrawing = (draw: DrawArticle): Effect.Effect<void, GradeError> =>
  draw(LOADERS, SLUG).pipe(
    Effect.flatMap(renderedOf),
    Effect.catchDefect((defect) =>
      Effect.fail(failed(`drawing the article threw: ${String(defect)}`)),
    ),
    Effect.flatMap(gradeHtml),
  );

/** @hime5 entry-markdown.test.skill-tasks.compile-rejections */
const COMPILE_REJECTIONS = [
  {
    name: "rejects a plugin built from mdx() without enforce pre",
    build: pluginWithoutEnforce,
    message: "expected enforce to be pre, got nothing",
  },
  {
    name: "rejects markdownPlugin, which compiles for React",
    build: markdownPlugin,
    message: `expected the module to import its JSX runtime from ${RUNTIME}/jsx-runtime, got react/jsx-runtime`,
  },
  {
    name: "rejects a JSX import source set by hand",
    build: pluginWithOwnImportSource,
    message: `expected the module to import its JSX runtime from ${RUNTIME}/jsx-runtime, got @r_masseater/entry-markdown/jsx-runtime`,
  },
  {
    name: "rejects a plugin that drops the remark plugins of the site",
    build: pluginWithoutSitePlugins,
    message: "expected the remark plugin of the site to turn ping into pong",
  },
  {
    name: "rejects options written by hand without the common plugins",
    build: pluginWithOwnOptions,
    message: "expected the module to export frontmatter",
  },
] as const;

/** @hime5 entry-markdown.test.skill-tasks.render-rejections */
const RENDER_REJECTIONS = [
  {
    name: "rejects reading a body that was not preloaded",
    draw: drawWithoutPreload,
    message: "expected the article to draw its heading",
  },
  {
    name: "rejects components without markdownViews",
    draw: drawWithoutViews,
    message:
      "drawing the article threw: Error: Expected component `FootnoteRef` to be defined: you likely forgot to import, pass, or provide it.",
  },
  {
    name: "rejects a path that is not a glob key",
    draw: drawFromRelativePath,
    message: "expected the article to draw its heading",
  },
] as const;

layer(Layer.empty, { excludeTestServices: true })("skill task: compile-markdown-articles", (it) => {
  it.effect(
    "accepts effectUiMarkdownPlugin with the remark plugins of the site",
    () => gradePlugin(effectUiMarkdownPlugin),
    SHIKI_LOAD,
  );

  it.effect(
    `grades the module in ${COMPILE_CANDIDATE_VARIABLE}`,
    () =>
      gradeCandidate({
        variable: COMPILE_CANDIDATE_VARIABLE,
        name: "plugin",
        isValue: isBuild,
        grade: gradePlugin,
      }),
    SHIKI_LOAD,
  );

  it.effect.each(COMPILE_REJECTIONS)(
    "$name",
    ({ build, message }) => rejects(gradePlugin(build), message),
    SHIKI_LOAD,
  );
});

layer(Layer.empty, { excludeTestServices: true })("skill task: render-markdown-bodies", (it) => {
  it.effect(
    "accepts bodyStore with a preload and markdownViews",
    () => gradeDrawing(drawPreloaded),
    SHIKI_LOAD,
  );

  it.effect(
    `grades the module in ${RENDER_CANDIDATE_VARIABLE}`,
    () =>
      gradeCandidate({
        variable: RENDER_CANDIDATE_VARIABLE,
        name: "drawArticle",
        isValue: isDrawArticle,
        grade: gradeDrawing,
      }),
    SHIKI_LOAD,
  );

  it.effect.each(RENDER_REJECTIONS)(
    "$name",
    ({ draw, message }) => rejects(gradeDrawing(draw), message),
    SHIKI_LOAD,
  );
});
