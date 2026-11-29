import { Array as Arr, Order, Schema, Stream, String as Str, pipe } from "effect";
import type { Effect } from "effect";
import { pageSlug } from "security-headers/static";
import { SitemapStream } from "sitemap";

const PAGE_EXTENSION = ".html";
const NOT_FOUND_PAGE = "404.html";

const taggedError = Schema.TaggedError;

export class SitemapFailed extends taggedError<SitemapFailed, { readonly brand: unique symbol }>()(
  "SitemapFailed",
  { message: Schema.String },
) {}

const sortPaths = (paths: readonly string[]): readonly string[] => Arr.sort(paths, Order.String);

export const sitemapPaths = (entries: readonly string[]): readonly string[] =>
  pipe(
    entries,
    Arr.filter(Str.endsWith(PAGE_EXTENSION)),
    Arr.filter((page) => !Str.endsWith(NOT_FOUND_PAGE)(page)),
    Arr.map((page) => `/${pageSlug(page)}`),
    sortPaths,
  );

const sitemapStream = ({
  origin,
  paths,
}: Readonly<{ origin: string; paths: readonly string[] }>): SitemapStream => {
  const stream = new SitemapStream({ hostname: origin });
  for (const url of paths) {
    stream.write({ url });
  }
  stream.end();
  return stream;
};

export const sitemapXml = (
  options: Readonly<{ origin: string; paths: readonly string[] }>,
): Effect.Effect<string, SitemapFailed> =>
  pipe(
    Stream.fromAsyncIterable(sitemapStream(options), (cause) =>
      SitemapFailed.make({ message: String(cause) }),
    ),
    Stream.mkString,
  );
