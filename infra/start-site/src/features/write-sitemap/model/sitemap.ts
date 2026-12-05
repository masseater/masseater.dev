import { pageSlug } from "@r_masseater/masseater-utils/security-headers/static";
import {
  Array as Arr,
  Option,
  Order,
  Record as Rec,
  Schema,
  Stream,
  String as Str,
  pipe,
} from "effect";
import type { Effect } from "effect";
import { SitemapStream } from "sitemap";

const PAGE_EXTENSION = ".html";
const NOT_FOUND_PAGE = "404.html";
const MODIFIED_TIME = /<meta property="article:modified_time" content="(?<date>[^"]+)"/u;

const taggedError = Schema.TaggedError;

export class SitemapFailed extends taggedError<SitemapFailed, { readonly brand: unique symbol }>()(
  "SitemapFailed",
  { message: Schema.String },
) {}

export type SitemapPage = Readonly<{ file: string; path: string }>;

export type SitemapUrl = Readonly<{ url: string; lastmod?: string }>;

const byPath = Order.mapInput(Order.String, ({ path }: SitemapPage) => path);

const sortPages = (pages: readonly SitemapPage[]): readonly SitemapPage[] =>
  Arr.sort(pages, byPath);

export const sitemapPages = (entries: readonly string[]): readonly SitemapPage[] =>
  pipe(
    entries,
    Arr.filter(Str.endsWith(PAGE_EXTENSION)),
    Arr.filter((page) => !Str.endsWith(NOT_FOUND_PAGE)(page)),
    Arr.map((file) => ({ file, path: `/${pageSlug(file)}` })),
    sortPages,
  );

export const modifiedTime = (html: string): Option.Option<string> =>
  pipe(
    html,
    Str.match(MODIFIED_TIME),
    Option.flatMap(({ groups }) => Option.fromNullishOr(groups)),
    Option.flatMap((groups) => Rec.get(groups, "date")),
  );

export const sitemapUrl = ({ path }: SitemapPage, html: string): SitemapUrl =>
  Option.match(modifiedTime(html), {
    onNone: () => ({ url: path }),
    onSome: (lastmod) => ({ url: path, lastmod }),
  });

const sitemapStream = ({
  origin,
  urls,
}: Readonly<{ origin: string; urls: readonly SitemapUrl[] }>): SitemapStream => {
  const stream = new SitemapStream({ hostname: origin });
  for (const url of urls) {
    stream.write(url);
  }
  stream.end();
  return stream;
};

export const sitemapXml = (
  options: Readonly<{ origin: string; urls: readonly SitemapUrl[] }>,
): Effect.Effect<string, SitemapFailed> =>
  pipe(
    Stream.fromAsyncIterable(sitemapStream(options), (cause) =>
      SitemapFailed.make({ message: String(cause) }),
    ),
    Stream.mkString,
  );
