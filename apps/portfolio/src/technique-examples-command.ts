import { runMain } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Record as Rec,
  Result,
  Schema,
  String as Str,
  pipe,
} from "effect";
import type { Nodes } from "mdast";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

import {
  ExamplesFile,
  commons,
  pageImages,
  underscored,
} from "#/fetch-technique-examples/index.ts";
import type { ExampleValue, Examples, Licensed } from "#/fetch-technique-examples/index.ts";

/** @hime5 portfolio.technique-examples-command.article */
const ARTICLE = "content/slogs/video-vj-techniques.md";

/** @hime5 portfolio.technique-examples-command.output */
const OUTPUT = "src/technique/generated/examples.json";

/** @hime5 portfolio.technique-examples-command.markdown-parser */
const markdownParser = unified().use(remarkParse).use(remarkFrontmatter, ["yaml"]).use(remarkGfm);

/** @hime5 portfolio.technique-examples-command.wiki-hosts */
const WIKI_HOSTS: Readonly<Record<string, string>> = {
  "en.wikipedia.org": "en",
  "ja.wikipedia.org": "ja",
};

/** @hime5 portfolio.technique-examples-command.wiki-prefix */
const WIKI_PREFIX = "/wiki/";

/** @hime5 portfolio.technique-examples-command.link */
type Link = Readonly<{ url: string; lang: string; title: string }>;

/** @hime5 portfolio.technique-examples-command.image */
type Image = Readonly<{ url: string; title: string; file: string }>;

const titleOf = (pathname: string): string =>
  Str.replaceAll("_", " ")(decodeURIComponent(Str.slice(WIKI_PREFIX.length)(pathname)));

const linkOf = (rawUrl: string): Option.Option<Link> =>
  pipe(
    Result.try(() => new URL(rawUrl)),
    Result.getSuccess,
    Option.filter(
      (parsed) => parsed.protocol === "https:" && Str.startsWith(WIKI_PREFIX)(parsed.pathname),
    ),
    Option.flatMap((parsed) =>
      pipe(
        Rec.get(WIKI_HOSTS, parsed.hostname),
        Option.map((lang) => ({
          url: rawUrl,
          lang,
          title: titleOf(parsed.pathname),
        })),
      ),
    ),
  );

const linkUrlsOfNode = (node: Nodes): readonly string[] => {
  if (node.type === "link") {
    return [node.url];
  }
  if ("children" in node) {
    return pipe(node.children, Arr.flatMap(linkUrlsOfNode));
  }
  return [];
};

const linksIn = (article: string): readonly Link[] =>
  pipe(
    linkUrlsOfNode(markdownParser.parse(article)),
    Arr.flatMap((url) => Option.toArray(linkOf(url))),
    Arr.dedupeWith((left, right) => left.url === right.url),
  );

const imagesIn = Effect.fn("imagesIn")(function* imagesIn(lang: string, links: readonly Link[]) {
  const titles = pipe(
    links,
    Arr.map(({ title }) => title),
  );
  const files = yield* pageImages(lang, titles);
  return pipe(
    links,
    Arr.flatMap(({ url, title }) =>
      pipe(
        Rec.get(files, title),
        Option.map((file): Image => ({ url, title, file: underscored(file) })),
        Option.toArray,
      ),
    ),
  );
});

const examplesOf = (
  images: readonly Image[],
  licensed: Readonly<Record<string, Licensed>>,
): typeof Examples.Type =>
  pipe(
    images,
    Arr.flatMap(({ url, title, file }) =>
      pipe(
        Rec.get(licensed, file),
        Option.map((example) => [url, { title, ...example }] as const),
        Option.toArray,
      ),
    ),
    Rec.fromEntries,
  );

const byUrl = Order.mapInput(Order.String, ([url]: readonly [string, ExampleValue]) => url);

const collectImages = Effect.fn("collectImages")(function* collectImages(links: readonly Link[]) {
  const found = yield* pipe(
    links,
    Arr.groupBy(({ lang }) => lang),
    Rec.toEntries,
    (items) => Effect.forEach(items, ([lang, group]) => imagesIn(lang, group), { concurrency: 1 }),
  );
  const images = Arr.flatten(found);
  const files = pipe(
    images,
    Arr.map(({ file }) => file),
    Arr.dedupe,
  );
  const licensed = yield* commons(Arr.sort(files, Order.String));
  return examplesOf(images, licensed);
});

/** @hime5 portfolio.technique-examples-command.program */
const program = Effect.gen(function* collectExamples() {
  const fileSystem = yield* FileSystem.FileSystem;
  const article = yield* fileSystem.readFileString(ARTICLE);
  const links = linksIn(article);
  const collected = yield* collectImages(links);
  const previous = yield* fileSystem.readFileString(OUTPUT).pipe(
    Effect.flatMap(Schema.decodeEffect(ExamplesFile)),
    Effect.orElseSucceed((): typeof Examples.Type => ({})),
  );
  const merged = Rec.toEntries({ ...previous, ...collected });
  const sorted = Rec.fromEntries(Arr.sort(merged, byUrl));
  const encoded = yield* Schema.encodeEffect(ExamplesFile)(sorted);
  yield* fileSystem.writeFileString(OUTPUT, `${encoded}\n`);
  yield* Effect.logInfo("technique-examples.collected").pipe(
    Effect.annotateLogs({ examples: Rec.size(sorted), links: links.length }),
  );
});

export const runTechniqueExamples = (): void => {
  program.pipe(Effect.scoped, runMain("technique-examples"));
};
