import { extensionOf } from "@r_masseater/quinvaro";
import { Array as Arr, Option, Order, String as Str, pipe } from "effect";

/** @hime5 monkey-test.pages.page-limit */
const PAGE_LIMIT = 12;

/** @hime5 monkey-test.pages.document-extensions */
const DOCUMENT_EXTENSIONS: ReadonlySet<string> = new Set(["", ".html", ".htm"]);

const isDocumentPath = (pathname: string): boolean =>
  DOCUMENT_EXTENSIONS.has(
    extensionOf(pathname).pipe(
      Option.getOrElse(() => ""),
      Str.toLowerCase,
    ),
  );

const parsed = (href: string, base: string): Option.Option<URL> =>
  Option.liftThrowable((text: string) => new URL(text, base))(href);

const withoutFragment = (url: URL): string => `${url.origin}${url.pathname}${url.search}`;

export const pagesOf = (
  input: Readonly<{ origin: string; hrefs: readonly string[] }>,
): readonly string[] => {
  const root = `${input.origin}/`;
  const linked = pipe(
    input.hrefs,
    Arr.flatMap((href) => Option.toArray(parsed(href, root))),
    Arr.filter((url) => url.origin === input.origin && isDocumentPath(url.pathname)),
    Arr.map(withoutFragment),
    Arr.filter((url) => url !== root),
    Arr.dedupe,
    Arr.sortWith((url) => url, Order.String),
    Arr.take(PAGE_LIMIT),
  );
  return [root, ...linked];
};
