import { runMain } from "@r_masseater/node-repo/node-main";
import { groupOf } from "@r_masseater/node-repo/text";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Order,
  Path,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

import { commonsSizes, underscored } from "#/fetch-technique-examples/index.ts";
import { IMAGE_SIZES_FILE, ImageSizesFile } from "#/vite/index.ts";
import type { ImageSize } from "#/vite/index.ts";

/** @hime5 portfolio.image-sizes-command.content */
const CONTENT = "content";

/** @hime5 portfolio.image-sizes-command.image */
const IMAGE = /!\[[^\]]*\]\((?<url>https:\/\/upload\.wikimedia\.org\/[^)\s]+)\)/gu;

/** @hime5 portfolio.image-sizes-command.thumb */
const THUMB = /\/thumb\/\w\/\w\w\/(?<file>[^/]+)\/(?<width>\d+)px-[^/]+$/u;

/** @hime5 portfolio.image-sizes-command.original */
const ORIGINAL = /\/commons\/\w\/\w\w\/(?<file>[^/]+)$/u;

/** @hime5 portfolio.image-sizes-command.wanted */
type Wanted = Readonly<{ url: string; file: string; width: Option.Option<number> }>;

const fileOf = (encoded: string): string => underscored(decodeURIComponent(encoded));

const wantedOf = (url: string): Option.Option<Wanted> => {
  const thumb = pipe(
    Option.fromNullishOr(THUMB.exec(url)),
    Option.flatMap((match) =>
      Option.all({ file: groupOf("file")(match), width: groupOf("width")(match) }),
    ),
    Option.map(({ file, width }) => ({
      url,
      file: fileOf(file),
      width: Option.some(Number(width)),
    })),
  );
  return Option.orElse(thumb, () =>
    pipe(
      Option.fromNullishOr(ORIGINAL.exec(url)),
      Option.flatMap(groupOf("file")),
      Option.map((file) => ({ url, file: fileOf(file), width: Option.none() })),
    ),
  );
};

const urlsIn = (text: string): readonly string[] =>
  pipe(Arr.fromIterable(Str.matchAll(IMAGE)(text)), Arr.map(groupOf("url")), Arr.getSomes);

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
