import { runMain } from "@r_masseater/node-repo/node-main";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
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

import { commonsSizes, underscored } from "#/fetch-technique-examples/index.ts";
import { IMAGE_SIZES_FILE, ImageSizesFile } from "#/vite/index.ts";
import type { ImageSize } from "#/vite/index.ts";

/** @hime5 portfolio.image-sizes-command.content */
const CONTENT = "content";

/** @hime5 portfolio.image-sizes-command.wikimedia-origin */
const WIKIMEDIA_ORIGIN = "https://upload.wikimedia.org";

/** @hime5 portfolio.image-sizes-command.markdown-parser */
const markdownParser = unified().use(remarkParse).use(remarkFrontmatter, ["yaml"]).use(remarkGfm);

/** @hime5 portfolio.image-sizes-command.thumb-tail-length */
const THUMB_TAIL_LENGTH = 5;

/** @hime5 portfolio.image-sizes-command.original-tail-length */
const ORIGINAL_TAIL_LENGTH = 4;

/** @hime5 portfolio.image-sizes-command.hash-one-length */
const HASH_ONE_LENGTH = 1;

/** @hime5 portfolio.image-sizes-command.hash-two-length */
const HASH_TWO_LENGTH = 2;

/** @hime5 portfolio.image-sizes-command.px-marker */
const PX_MARKER = "px-";

/** @hime5 portfolio.image-sizes-command.start */
const START = 0;

/** @hime5 portfolio.image-sizes-command.wanted */
type Wanted = Readonly<{ url: string; file: string; width: Option.Option<number> }>;

const fileOf = (encoded: string): string => underscored(decodeURIComponent(encoded));

const parseWidth = (filename: string): Option.Option<number> =>
  pipe(
    Str.indexOf(PX_MARKER)(filename),
    Option.map((index) => Str.slice(START, index)(filename)),
    Option.filter(Str.isNonEmpty),
    Option.map(Number),
    Option.filter((value) => Number.isInteger(value) && value > START),
  );

const hasCommonsHash = (h1: string | undefined, h2: string | undefined): boolean =>
  Str.isString(h1) &&
  h1.length === HASH_ONE_LENGTH &&
  Str.isString(h2) &&
  h2.length === HASH_TWO_LENGTH;

const isThumbTail = (
  kind: string | undefined,
  h1: string | undefined,
  h2: string | undefined,
): boolean => kind === "thumb" && hasCommonsHash(h1, h2);

const thumbEntry = (url: string, fileName: string, thumb: string): Option.Option<Wanted> =>
  pipe(
    parseWidth(thumb),
    Option.map((width) => ({ url, file: fileOf(fileName), width: Option.some(width) })),
  );

const thumbWantedOf = (url: string, segments: readonly string[]): Option.Option<Wanted> => {
  const [kind, h1, h2, file, thumbName] = Arr.takeRight(segments, THUMB_TAIL_LENGTH);
  if (!isThumbTail(kind, h1, h2)) {
    return Option.none();
  }
  const names = Option.all({
    fileName: Option.fromUndefinedOr(file),
    thumb: Option.fromUndefinedOr(thumbName),
  });
  return pipe(
    names,
    Option.flatMap(({ fileName, thumb }) => thumbEntry(url, fileName, thumb)),
  );
};

const originalWantedOf = (url: string, segments: readonly string[]): Option.Option<Wanted> => {
  const [kind, h1, h2, file] = Arr.takeRight(segments, ORIGINAL_TAIL_LENGTH);
  const valid = kind === "commons" && hasCommonsHash(h1, h2) && Str.isString(file);
  if (!valid) {
    return Option.none();
  }
  return Option.some({ url, file: fileOf(file), width: Option.none() });
};

const wantedOf = (url: string): Option.Option<Wanted> =>
  pipe(
    Result.try(() => new URL(url)),
    Result.getSuccess,
    Option.flatMap((parsed) => {
      const segments = pipe(Str.split(parsed.pathname, "/"), Arr.filter(Str.isNonEmpty));
      return Option.orElse(thumbWantedOf(url, segments), () => originalWantedOf(url, segments));
    }),
  );

const imageUrlsOfNode = (node: Nodes): readonly string[] => {
  if (node.type === "image") {
    return pipe(
      Result.try(() => new URL(node.url)),
      Result.getSuccess,
      Option.filter((parsed) => parsed.origin === WIKIMEDIA_ORIGIN),
      Option.map(() => node.url),
      Option.toArray,
    );
  }
  if ("children" in node) {
    return pipe(node.children, Arr.flatMap(imageUrlsOfNode));
  }
  return [];
};

const urlsIn = (text: string): readonly string[] => imageUrlsOfNode(markdownParser.parse(text));

/** @hime5 portfolio.image-sizes-command.markdown-urls */
const markdownUrls = Effect.gen(function* markdownUrls() {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const names = yield* fileSystem.readDirectory(CONTENT, { recursive: true });
  const markdown = pipe(names, Arr.filter(Str.endsWith(".md")));
  const texts = yield* Effect.forEach(
    markdown,
    (name) => fileSystem.readFileString(path.join(CONTENT, name)),
    { concurrency: 1 },
  );
  return pipe(texts, Arr.flatMap(urlsIn), Arr.dedupe);
});

const widthKey = (width: Option.Option<number>): string =>
  Option.match(width, { onNone: () => "original", onSome: String });

const sizesOf = Effect.fn("sizesOf")(function* sizesOf(group: readonly Wanted[]) {
  const width = pipe(
    Arr.head(group),
    Option.flatMap((first) => first.width),
  );
  const files = pipe(
    group,
    Arr.map(({ file }) => file),
    Arr.dedupe,
  );
  const found = yield* commonsSizes(files, width);
  return pipe(
    group,
    Arr.flatMap(({ url, file }) =>
      pipe(
        Rec.get(found, file),
        Option.map((size): readonly [string, ImageSize] => [url, size]),
        Option.toArray,
      ),
    ),
  );
});

const byUrl = Order.mapInput(Order.String, ([url]: readonly [string, ImageSize]) => url);

/** @hime5 portfolio.image-sizes-command.program */
const program = Effect.gen(function* recordImageSizes() {
  const fileSystem = yield* FileSystem.FileSystem;
  const urls = yield* markdownUrls;
  const wanted = pipe(urls, Arr.map(wantedOf), Arr.getSomes);
  const groups = Rec.values(Arr.groupBy(wanted, ({ width }) => widthKey(width)));
  const found = yield* Effect.forEach(groups, sizesOf, { concurrency: 1 });
  const sorted = Rec.fromEntries(Arr.sort(Arr.flatten(found), byUrl));
  const encoded = yield* Schema.encodeEffect(ImageSizesFile)(sorted);
  yield* fileSystem.writeFileString(IMAGE_SIZES_FILE, `${encoded}\n`);
  yield* Effect.logInfo("image-sizes.recorded").pipe(
    Effect.annotateLogs({ images: Rec.size(sorted), urls: urls.length }),
  );
});

export const runImageSizes = (): void => {
  program.pipe(Effect.scoped, runMain("image-sizes"));
};
